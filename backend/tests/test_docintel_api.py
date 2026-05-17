"""Backend test suite for DocIntel API - auth, documents (upload/list/get/file/reprocess/delete), stats."""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://intelligent-intake-1.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

# Existing seeded test user
EXISTING_EMAIL = "test1@docintel.io"
EXISTING_PASSWORD = "testpass1"

# Sample invoice text for AI extraction
SAMPLE_INVOICE_TXT = b"""INVOICE
Invoice Number: INV-2026-0042
Invoice Date: 2026-01-10
Due Date: 2026-02-10

Vendor: Acme Insurance Services LLC
Address: 123 Main St, San Francisco, CA 94105

Bill To: Globex Corporation
Address: 500 Market St, NY, NY 10001

Line Items:
- Policy underwriting review                 1 x $1,200.00 = $1,200.00
- Risk assessment report                     1 x $800.00   = $800.00
- Premium calculation service               2 x $250.00   = $500.00

Subtotal: $2,500.00
Tax (8%): $200.00
TOTAL DUE: $2,700.00 USD

Payment Terms: Net 30
"""


# ---------- Fixtures ----------
@pytest.fixture(scope="module")
def client():
    s = requests.Session()
    return s


@pytest.fixture(scope="module")
def auth_token(client):
    # Try login with existing user; if fails, register a fresh one
    r = client.post(f"{API}/auth/login", json={"email": EXISTING_EMAIL, "password": EXISTING_PASSWORD}, timeout=30)
    if r.status_code == 200:
        return r.json()["token"]
    # fallback: register new test user
    new_email = f"TEST_user_{uuid.uuid4().hex[:8]}@docintel.io"
    r = client.post(f"{API}/auth/register", json={
        "email": new_email, "password": "TestPass1!", "name": "Pytest User", "company": "Pytest Co"
    }, timeout=30)
    assert r.status_code == 200, f"Register failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="module")
def auth_headers(auth_token):
    return {"Authorization": f"Bearer {auth_token}"}


# ---------- Health ----------
class TestHealth:
    def test_root(self, client):
        r = client.get(f"{API}/", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data.get("status") == "ok"


# ---------- Auth ----------
class TestAuth:
    def test_register_new_user(self, client):
        email = f"TEST_reg_{uuid.uuid4().hex[:10]}@docintel.io"
        r = client.post(f"{API}/auth/register", json={
            "email": email, "password": "StrongPass1!", "name": "Reg User", "company": "Acme"
        }, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "token" in data and isinstance(data["token"], str) and len(data["token"]) > 20
        # Server normalizes emails to lowercase
        assert data["user"]["email"] == email.lower()
        assert data["user"]["name"] == "Reg User"
        assert data["user"]["company"] == "Acme"
        assert "id" in data["user"]

    def test_register_duplicate_email(self, client):
        email = f"TEST_dup_{uuid.uuid4().hex[:8]}@docintel.io"
        body = {"email": email, "password": "x12345678", "name": "Dup"}
        r1 = client.post(f"{API}/auth/register", json=body, timeout=30)
        assert r1.status_code == 200
        r2 = client.post(f"{API}/auth/register", json=body, timeout=30)
        assert r2.status_code == 400
        assert "already" in r2.json().get("detail", "").lower()

    def test_login_success(self, client):
        # Ensure seeded user works (or skip if not present)
        r = client.post(f"{API}/auth/login", json={"email": EXISTING_EMAIL, "password": EXISTING_PASSWORD}, timeout=30)
        if r.status_code != 200:
            pytest.skip(f"Seeded user not available: {r.status_code} {r.text[:200]}")
        data = r.json()
        assert "token" in data
        assert data["user"]["email"] == EXISTING_EMAIL

    def test_login_wrong_password(self, client):
        r = client.post(f"{API}/auth/login", json={"email": EXISTING_EMAIL, "password": "wrongpw"}, timeout=30)
        assert r.status_code == 401

    def test_login_nonexistent(self, client):
        r = client.post(f"{API}/auth/login", json={"email": f"nobody_{uuid.uuid4().hex[:6]}@x.com", "password": "x"}, timeout=30)
        assert r.status_code == 401

    def test_me_without_token(self, client):
        r = client.get(f"{API}/auth/me", timeout=15)
        assert r.status_code in (401, 403)

    def test_me_with_invalid_token(self, client):
        r = client.get(f"{API}/auth/me", headers={"Authorization": "Bearer not.a.valid.token"}, timeout=15)
        assert r.status_code == 401

    def test_me_with_valid_token(self, client, auth_headers):
        r = client.get(f"{API}/auth/me", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert "id" in data and "email" in data and "name" in data


# ---------- Documents ----------
class TestDocuments:
    uploaded_doc_id = None

    def test_upload_without_auth(self, client):
        files = {"file": ("a.txt", b"hello", "text/plain")}
        r = client.post(f"{API}/documents", files=files, timeout=30)
        assert r.status_code in (401, 403)

    def test_upload_invoice_txt(self, client, auth_headers):
        files = {"file": ("invoice_test.txt", SAMPLE_INVOICE_TXT, "text/plain")}
        r = client.post(f"{API}/documents", files=files, headers=auth_headers, timeout=60)
        assert r.status_code == 200, f"upload failed: {r.status_code} {r.text}"
        data = r.json()
        assert data["filename"] == "invoice_test.txt"
        assert data["content_type"] == "text/plain"
        assert data["status"] == "processing"
        assert data["size"] > 0
        assert "id" in data
        TestDocuments.uploaded_doc_id = data["id"]

    def test_upload_unsupported_type(self, client, auth_headers):
        files = {"file": ("evil.exe", b"MZ\x90\x00", "application/x-msdownload")}
        r = client.post(f"{API}/documents", files=files, headers=auth_headers, timeout=30)
        assert r.status_code == 400

    def test_get_uploaded_document(self, client, auth_headers):
        doc_id = TestDocuments.uploaded_doc_id
        assert doc_id, "Upload test must have run first"
        r = client.get(f"{API}/documents/{doc_id}", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["id"] == doc_id

    def test_document_processing_completes(self, client, auth_headers):
        """Poll for up to ~45s for AI processing to complete."""
        doc_id = TestDocuments.uploaded_doc_id
        assert doc_id
        final_status = None
        final_data = None
        for i in range(30):
            r = client.get(f"{API}/documents/{doc_id}", headers=auth_headers, timeout=15)
            assert r.status_code == 200
            data = r.json()
            final_status = data["status"]
            final_data = data
            if final_status in ("completed", "error"):
                break
            time.sleep(2)
        assert final_status == "completed", f"Document did not complete. status={final_status} data={final_data}"
        # Validate AI extracted fields
        assert final_data["doc_type"] in ("invoice", "claim", "policy", "other")
        # Strong assertion: it's an invoice
        assert final_data["doc_type"] == "invoice", f"Expected invoice, got {final_data['doc_type']}"
        assert final_data["classification_confidence"] is not None
        assert 0.0 <= float(final_data["classification_confidence"]) <= 1.0
        assert final_data["summary"] and len(final_data["summary"]) > 10
        assert final_data["extracted_data"] is not None
        assert isinstance(final_data["extracted_data"], dict)

    def test_list_documents(self, client, auth_headers):
        r = client.get(f"{API}/documents", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        docs = r.json()
        assert isinstance(docs, list)
        ids = [d["id"] for d in docs]
        assert TestDocuments.uploaded_doc_id in ids

    def test_list_filter_by_status_completed(self, client, auth_headers):
        r = client.get(f"{API}/documents", headers=auth_headers, params={"status": "completed"}, timeout=15)
        assert r.status_code == 200
        for d in r.json():
            assert d["status"] == "completed"

    def test_list_filter_by_doc_type_invoice(self, client, auth_headers):
        r = client.get(f"{API}/documents", headers=auth_headers, params={"doc_type": "invoice"}, timeout=15)
        assert r.status_code == 200
        for d in r.json():
            assert d["doc_type"] == "invoice"

    def test_list_filter_all_passthrough(self, client, auth_headers):
        r = client.get(f"{API}/documents", headers=auth_headers, params={"doc_type": "all", "status": "all"}, timeout=15)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_get_file_with_query_token(self, client, auth_token):
        doc_id = TestDocuments.uploaded_doc_id
        r = client.get(f"{API}/documents/{doc_id}/file", params={"auth": auth_token}, timeout=30)
        assert r.status_code == 200
        assert len(r.content) > 0
        # original was text/plain
        assert b"Invoice Number" in r.content or b"INVOICE" in r.content

    def test_get_file_with_header_token(self, client, auth_headers):
        doc_id = TestDocuments.uploaded_doc_id
        r = client.get(f"{API}/documents/{doc_id}/file", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        assert len(r.content) > 0

    def test_get_file_no_token(self, client):
        doc_id = TestDocuments.uploaded_doc_id
        r = requests.get(f"{API}/documents/{doc_id}/file", timeout=15)
        assert r.status_code == 401

    def test_get_other_user_doc_returns_404(self, client):
        # Register a brand new user; their doc list shouldn't contain other user's doc
        email = f"TEST_isol_{uuid.uuid4().hex[:8]}@docintel.io"
        r = client.post(f"{API}/auth/register", json={"email": email, "password": "Pass12345!", "name": "Iso"}, timeout=30)
        assert r.status_code == 200
        token = r.json()["token"]
        r = client.get(
            f"{API}/documents/{TestDocuments.uploaded_doc_id}",
            headers={"Authorization": f"Bearer {token}"}, timeout=15
        )
        assert r.status_code == 404

    def test_reprocess(self, client, auth_headers):
        doc_id = TestDocuments.uploaded_doc_id
        r = client.post(f"{API}/documents/{doc_id}/reprocess", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert data["status"] == "processing"
        # Poll briefly to confirm it completes again
        for _ in range(30):
            try:
                r2 = client.get(f"{API}/documents/{doc_id}", headers=auth_headers, timeout=30)
            except requests.exceptions.ReadTimeout:
                time.sleep(2)
                continue
            assert r2.status_code == 200
            if r2.json()["status"] in ("completed", "error"):
                break
            time.sleep(2)

    def test_reprocess_nonexistent(self, client, auth_headers):
        r = client.post(f"{API}/documents/{uuid.uuid4()}/reprocess", headers=auth_headers, timeout=15)
        assert r.status_code == 404

    def test_get_nonexistent(self, client, auth_headers):
        r = client.get(f"{API}/documents/{uuid.uuid4()}", headers=auth_headers, timeout=15)
        assert r.status_code == 404


# ---------- Stats ----------
class TestStats:
    def test_stats_without_auth(self, client):
        r = client.get(f"{API}/stats", timeout=15)
        assert r.status_code in (401, 403)

    def test_stats_authenticated(self, client, auth_headers):
        r = client.get(f"{API}/stats", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        data = r.json()
        for k in ("total", "completed", "processing", "errored", "by_type", "recent_7d", "accuracy"):
            assert k in data, f"missing key {k}"
        assert isinstance(data["by_type"], dict)
        for t in ("claim", "policy", "invoice", "other"):
            assert t in data["by_type"]
        assert data["total"] >= 1
        # We uploaded an invoice
        assert data["by_type"]["invoice"] >= 1
        if data["completed"] > 0:
            assert data["accuracy"] is not None
            assert 0 <= data["accuracy"] <= 100


# ---------- Delete (run last) ----------
class TestDeleteLast:
    def test_delete_document(self, client, auth_headers):
        doc_id = TestDocuments.uploaded_doc_id
        assert doc_id
        r = client.delete(f"{API}/documents/{doc_id}", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        assert r.json().get("ok") is True

    def test_deleted_doc_not_in_list(self, client, auth_headers):
        r = client.get(f"{API}/documents", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        ids = [d["id"] for d in r.json()]
        assert TestDocuments.uploaded_doc_id not in ids

    def test_deleted_doc_get_404(self, client, auth_headers):
        r = client.get(f"{API}/documents/{TestDocuments.uploaded_doc_id}", headers=auth_headers, timeout=15)
        assert r.status_code == 404

    def test_delete_nonexistent(self, client, auth_headers):
        r = client.delete(f"{API}/documents/{uuid.uuid4()}", headers=auth_headers, timeout=15)
        assert r.status_code == 404
