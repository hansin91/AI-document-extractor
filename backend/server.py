from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, BackgroundTasks, Header, Query, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import requests
import io
from pypdf import PdfReader
from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContentWithMimeType
import json
import re
import tempfile
import csv
import io as stdio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'changeme')
JWT_ALGO = "HS256"
EMERGENT_KEY = os.environ.get('EMERGENT_LLM_KEY')
APP_NAME = os.environ.get('APP_NAME', 'docintel')
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ===== Storage =====
storage_key: Optional[str] = None

def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    logger.info("Storage initialized")
    return storage_key

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str):
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# ===== Models =====
class UserSignup(BaseModel):
    email: EmailStr
    password: str
    name: str
    company: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserPublic(BaseModel):
    id: str
    email: str
    name: str
    company: Optional[str] = None
    created_at: str

class AuthResponse(BaseModel):
    token: str
    user: UserPublic

class DocumentPublic(BaseModel):
    id: str
    filename: str
    content_type: str
    size: int
    status: str  # processing | completed | error
    doc_type: Optional[str] = None  # claim | policy | invoice | other
    classification_confidence: Optional[float] = None
    summary: Optional[str] = None
    extracted_data: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None
    processed_with: Optional[str] = None
    risk_flags: Optional[List[str]] = None
    action_items: Optional[List[str]] = None
    created_at: str
    updated_at: str

# ===== Auth helpers =====
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def create_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(days=30),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGO])
        user_id = payload.get("sub")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ===== AI Processing =====
EXTRACTION_SYSTEM_PROMPT = """You are an expert insurance and enterprise document analyst. You analyze documents and return a STRICT JSON object with the following structure:

{
  "doc_type": "claim" | "policy" | "invoice" | "other",
  "classification_confidence": 0.0-1.0,
  "summary": "2-3 sentence executive summary",
  "extracted_data": {
    "key_fields": { ... domain-specific key/value pairs ... },
    "parties": [{"name": "...", "role": "..."}],
    "dates": [{"label": "...", "value": "YYYY-MM-DD"}],
    "amounts": [{"label": "...", "value": "...", "currency": "USD"}],
    "line_items": [{"description": "...", "quantity": "...", "amount": "..."}]
  },
  "risk_flags": ["..."],
  "action_items": ["..."]
}

Rules:
- For claims: extract claim_number, policy_number, claimant_name, incident_date, claim_amount, status, adjuster
- For policies: extract policy_number, insured_name, effective_date, expiration_date, premium, coverage_limits, deductible
- For invoices: extract invoice_number, vendor, customer, invoice_date, due_date, total_amount, tax, line_items
- Be precise. Use null for unknown fields. Use ISO date format. Numbers as strings if uncertain.
- Return ONLY valid JSON, no markdown fences, no commentary."""

def _extract_text_from_pdf(data: bytes) -> str:
    try:
        reader = PdfReader(io.BytesIO(data))
        text = []
        for page in reader.pages[:50]:  # cap at 50 pages
            text.append(page.extract_text() or "")
        return "\n".join(text)
    except Exception as e:
        logger.warning(f"PDF parse failed: {e}")
        return ""

def _strip_json(s: str) -> str:
    s = s.strip()
    if s.startswith("```"):
        s = re.sub(r"^```(?:json)?\s*", "", s)
        s = re.sub(r"\s*```$", "", s)
    return s.strip()

async def process_document(doc_id: str, storage_path: str, content_type: str, filename: str):
    try:
        data, _ = get_object(storage_path)
        text = ""
        use_vision = False

        if content_type == "application/pdf":
            text = _extract_text_from_pdf(data)
            # OCR fallback: if PDF has no extractable text (scanned image PDF), route to Gemini vision
            if len(text.strip()) < 40:
                logger.info(f"Doc {doc_id}: PDF text minimal ({len(text.strip())} chars), falling back to Gemini OCR")
                use_vision = True
        elif content_type.startswith("text/"):
            text = data.decode("utf-8", errors="ignore")
        elif content_type.startswith("image/"):
            use_vision = True
        else:
            text = f"[Binary file: {filename}, content-type: {content_type}]"

        parsed = None

        if use_vision:
            # Write to temp file for Gemini FileContentWithMimeType
            suffix = "." + (filename.split(".")[-1] if "." in filename else "bin")
            with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
                tmp.write(data)
                tmp_path = tmp.name
            try:
                vision_chat = LlmChat(
                    api_key=EMERGENT_KEY,
                    session_id=f"doc-vision-{doc_id}",
                    system_message=EXTRACTION_SYSTEM_PROMPT,
                ).with_model("gemini", "gemini-2.5-flash")
                file_attach = FileContentWithMimeType(file_path=tmp_path, mime_type=content_type)
                vmsg = UserMessage(
                    text=f"Analyze the attached document (filename: {filename}). Use OCR/vision to read its contents. Return the JSON analysis now.",
                    file_contents=[file_attach],
                )
                response = await vision_chat.send_message(vmsg)
                parsed = json.loads(_strip_json(response))
            finally:
                try:
                    os.unlink(tmp_path)
                except OSError:
                    pass
        else:
            if not text.strip():
                text = f"[Empty or unreadable file: {filename}]"
            text = text[:60000]
            chat = LlmChat(
                api_key=EMERGENT_KEY,
                session_id=f"doc-{doc_id}",
                system_message=EXTRACTION_SYSTEM_PROMPT,
            ).with_model("anthropic", "claude-sonnet-4-5-20250929")
            msg = UserMessage(text=f"Analyze this document (filename: {filename}). Document content:\n\n{text}\n\nReturn the JSON analysis now.")
            response = await chat.send_message(msg)
            parsed = json.loads(_strip_json(response))

        await db.documents.update_one(
            {"id": doc_id},
            {"$set": {
                "status": "completed",
                "doc_type": parsed.get("doc_type", "other"),
                "classification_confidence": parsed.get("classification_confidence"),
                "summary": parsed.get("summary"),
                "extracted_data": parsed.get("extracted_data") or {},
                "risk_flags": parsed.get("risk_flags") or [],
                "action_items": parsed.get("action_items") or [],
                "processed_with": "gemini-2.5-flash-vision" if use_vision else "claude-sonnet-4-5",
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }}
        )
        logger.info(f"Document {doc_id} processed successfully ({'vision' if use_vision else 'text'})")
    except json.JSONDecodeError as e:
        logger.error(f"JSON decode failed for {doc_id}: {e}")
        await db.documents.update_one(
            {"id": doc_id},
            {"$set": {
                "status": "error",
                "error_message": f"AI returned invalid JSON: {str(e)[:200]}",
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }}
        )
    except Exception as e:
        logger.exception(f"Processing failed for {doc_id}")
        await db.documents.update_one(
            {"id": doc_id},
            {"$set": {
                "status": "error",
                "error_message": str(e)[:300],
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }}
        )

# ===== Routes =====
@api_router.get("/")
async def root():
    return {"message": "DocIntel API", "status": "ok"}

# --- Auth ---
@api_router.post("/auth/register", response_model=AuthResponse)
async def register(payload: UserSignup):
    existing = await db.users.find_one({"email": payload.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "id": user_id,
        "email": payload.email.lower(),
        "name": payload.name,
        "company": payload.company,
        "password_hash": hash_password(payload.password),
        "created_at": now,
    }
    await db.users.insert_one(user_doc)
    token = create_token(user_id)
    return AuthResponse(token=token, user=UserPublic(
        id=user_id, email=payload.email.lower(), name=payload.name,
        company=payload.company, created_at=now
    ))

@api_router.post("/auth/login", response_model=AuthResponse)
async def login(payload: UserLogin):
    user = await db.users.find_one({"email": payload.email.lower()}, {"_id": 0})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token(user["id"])
    return AuthResponse(token=token, user=UserPublic(
        id=user["id"], email=user["email"], name=user["name"],
        company=user.get("company"), created_at=user["created_at"]
    ))

@api_router.get("/auth/me", response_model=UserPublic)
async def me(user=Depends(get_current_user)):
    return UserPublic(
        id=user["id"], email=user["email"], name=user["name"],
        company=user.get("company"), created_at=user["created_at"]
    )

# --- Documents ---
@api_router.post("/documents", response_model=DocumentPublic)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    user=Depends(get_current_user),
):
    allowed = {"application/pdf", "image/png", "image/jpeg", "image/jpg", "text/plain", "text/csv"}
    ct = file.content_type or "application/octet-stream"
    if ct not in allowed and not (file.filename and file.filename.lower().endswith((".pdf", ".png", ".jpg", ".jpeg", ".txt", ".csv"))):
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ct}")

    data = await file.read()
    if len(data) > 20 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 20MB)")

    ext = file.filename.split(".")[-1].lower() if file.filename and "." in file.filename else "bin"
    doc_id = str(uuid.uuid4())
    storage_path = f"{APP_NAME}/uploads/{user['id']}/{doc_id}.{ext}"

    try:
        result = put_object(storage_path, data, ct)
    except Exception as e:
        logger.exception("Upload to storage failed")
        raise HTTPException(status_code=500, detail=f"Storage upload failed: {str(e)[:200]}")

    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": doc_id,
        "user_id": user["id"],
        "filename": file.filename or f"document.{ext}",
        "content_type": ct,
        "size": result.get("size", len(data)),
        "storage_path": result["path"],
        "status": "processing",
        "doc_type": None,
        "classification_confidence": None,
        "summary": None,
        "extracted_data": None,
        "risk_flags": [],
        "action_items": [],
        "error_message": None,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    await db.documents.insert_one(doc)

    background_tasks.add_task(process_document, doc_id, result["path"], ct, doc["filename"])

    return DocumentPublic(**{k: doc.get(k) for k in DocumentPublic.model_fields.keys()})

@api_router.get("/documents", response_model=List[DocumentPublic])
async def list_documents(
    user=Depends(get_current_user),
    doc_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
):
    q: Dict[str, Any] = {"user_id": user["id"], "is_deleted": False}
    if doc_type and doc_type != "all":
        q["doc_type"] = doc_type
    if status and status != "all":
        q["status"] = status
    docs = await db.documents.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)
    return [DocumentPublic(**{k: d.get(k) for k in DocumentPublic.model_fields.keys()}) for d in docs]

@api_router.get("/documents/export")
async def export_documents(
    user=Depends(get_current_user),
    format: str = Query("json", regex="^(json|csv)$"),
    doc_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
):
    q: Dict[str, Any] = {"user_id": user["id"], "is_deleted": False}
    if doc_type and doc_type != "all":
        q["doc_type"] = doc_type
    if status and status != "all":
        q["status"] = status
    docs = await db.documents.find(q, {"_id": 0, "user_id": 0, "storage_path": 0, "is_deleted": 0}).sort("created_at", -1).to_list(2000)

    ts = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    if format == "json":
        body = json.dumps(docs, indent=2, default=str).encode("utf-8")
        return Response(
            content=body,
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="docintel-export-{ts}.json"'},
        )

    # CSV: flatten useful columns
    buf = stdio.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "id", "filename", "doc_type", "status", "classification_confidence",
        "summary", "size_bytes", "content_type", "processed_with",
        "key_fields", "parties", "dates", "amounts", "line_items",
        "risk_flags", "action_items", "created_at", "updated_at",
    ])
    for d in docs:
        ed = d.get("extracted_data") or {}
        writer.writerow([
            d.get("id", ""),
            d.get("filename", ""),
            d.get("doc_type") or "",
            d.get("status") or "",
            d.get("classification_confidence") if d.get("classification_confidence") is not None else "",
            (d.get("summary") or "").replace("\n", " "),
            d.get("size", ""),
            d.get("content_type", ""),
            d.get("processed_with") or "",
            json.dumps(ed.get("key_fields") or {}, default=str),
            json.dumps(ed.get("parties") or [], default=str),
            json.dumps(ed.get("dates") or [], default=str),
            json.dumps(ed.get("amounts") or [], default=str),
            json.dumps(ed.get("line_items") or [], default=str),
            json.dumps(d.get("risk_flags") or [], default=str),
            json.dumps(d.get("action_items") or [], default=str),
            d.get("created_at", ""),
            d.get("updated_at", ""),
        ])
    body = buf.getvalue().encode("utf-8")
    return Response(
        content=body,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="docintel-export-{ts}.csv"'},
    )

@api_router.get("/documents/{doc_id}", response_model=DocumentPublic)
async def get_document(doc_id: str, user=Depends(get_current_user)):
    doc = await db.documents.find_one({"id": doc_id, "user_id": user["id"], "is_deleted": False}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return DocumentPublic(**{k: doc.get(k) for k in DocumentPublic.model_fields.keys()})

@api_router.get("/documents/{doc_id}/file")
async def download_file(doc_id: str, auth: Optional[str] = Query(None), authorization: Optional[str] = Header(None)):
    # support either header or ?auth= token (for img/iframe src)
    token = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1]
    elif auth:
        token = auth
    if not token:
        raise HTTPException(status_code=401, detail="Missing token")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
        user_id = payload["sub"]
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    doc = await db.documents.find_one({"id": doc_id, "user_id": user_id, "is_deleted": False}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    data, ct = get_object(doc["storage_path"])
    return Response(content=data, media_type=doc.get("content_type", ct))

@api_router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str, user=Depends(get_current_user)):
    res = await db.documents.update_one(
        {"id": doc_id, "user_id": user["id"]},
        {"$set": {"is_deleted": True, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}

@api_router.post("/documents/{doc_id}/reprocess", response_model=DocumentPublic)
async def reprocess_document(doc_id: str, background_tasks: BackgroundTasks, user=Depends(get_current_user)):
    doc = await db.documents.find_one({"id": doc_id, "user_id": user["id"], "is_deleted": False}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    await db.documents.update_one(
        {"id": doc_id},
        {"$set": {"status": "processing", "error_message": None, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    background_tasks.add_task(process_document, doc_id, doc["storage_path"], doc["content_type"], doc["filename"])
    doc["status"] = "processing"
    return DocumentPublic(**{k: doc.get(k) for k in DocumentPublic.model_fields.keys()})

# --- Stats ---
@api_router.get("/stats")
async def stats(user=Depends(get_current_user)):
    base = {"user_id": user["id"], "is_deleted": False}
    total = await db.documents.count_documents(base)
    completed = await db.documents.count_documents({**base, "status": "completed"})
    processing = await db.documents.count_documents({**base, "status": "processing"})
    errored = await db.documents.count_documents({**base, "status": "error"})

    by_type = {}
    for t in ["claim", "policy", "invoice", "other"]:
        by_type[t] = await db.documents.count_documents({**base, "doc_type": t})

    # Recent activity (last 7 days count)
    week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
    recent_count = await db.documents.count_documents({**base, "created_at": {"$gte": week_ago}})

    accuracy = None
    if completed > 0:
        # average classification_confidence
        pipeline = [
            {"$match": {**base, "status": "completed", "classification_confidence": {"$ne": None}}},
            {"$group": {"_id": None, "avg": {"$avg": "$classification_confidence"}}}
        ]
        async for row in db.documents.aggregate(pipeline):
            accuracy = round((row.get("avg") or 0) * 100, 1)
            break

    return {
        "total": total,
        "completed": completed,
        "processing": processing,
        "errored": errored,
        "by_type": by_type,
        "recent_7d": recent_count,
        "accuracy": accuracy,
    }

# --- Mount ---
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    try:
        init_storage()
    except Exception as e:
        logger.error(f"Storage init failed at startup: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
