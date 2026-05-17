# DocIntel — Product Requirements Document

## Original Problem Statement
> Build me SaaS for AI document processing for insurance/enterprise workflows.

## Architecture
- **Backend**: FastAPI (Python) — JWT auth, document upload, AI extraction via Claude Sonnet 4.5 (`claude-sonnet-4-5-20250929`) using `emergentintegrations`, Emergent Object Storage for files, MongoDB for metadata.
- **Frontend**: React 19 + Tailwind + Shadcn UI. Swiss/Brutalist design (Light theme, Electric Cobalt #0047FF, Clash Display + IBM Plex Sans/Mono).
- **Background processing**: FastAPI `BackgroundTasks` extracts PDF text via `pypdf` then calls Claude for classification + structured JSON + summary.

## User Personas
1. **Claims Adjuster** — uploads claim docs, reviews extracted fields & risk flags.
2. **Underwriter** — reviews policies, validates terms and effective dates.
3. **Operations Lead** — monitors throughput, accuracy, queue health.

## Core Requirements (Static)
- Multi-format document intake (PDF, PNG/JPG, TXT, CSV — 20MB cap)
- AI classification (claim / policy / invoice / other) with confidence score
- Structured JSON extraction with parties, dates, amounts, line items
- AI-generated summary + risk flags + action items
- JWT authentication, per-user document isolation
- Audit trail: soft-delete, immutable timestamps
- Light theme dashboard (no dark mode)

## Implemented (2026-02 — Initial MVP)
- ✅ Marketing landing page with Swiss grid, asymmetric layout, 3 hero images, pricing tiers
- ✅ JWT auth (register / login / me) with bcrypt
- ✅ Document upload via drag-and-drop (multi-file)
- ✅ Document list with type + status filters + search
- ✅ Document detail: split view (source file preview ↔ extracted JSON + summary + risk flags + action items)
- ✅ Real AI extraction via Claude Sonnet 4.5 (98% confidence on invoice test)
- ✅ Emergent Object Storage integration
- ✅ Dashboard with stats (total, completed, processing, errored, by_type, recent_7d, accuracy)
- ✅ Reprocess + soft-delete
- ✅ Settings page
- ✅ Auto-refresh polling for in-flight processing docs
- ✅ Backend test suite: 31/31 passing

## Implemented (2026-02 — v0.2 Ops features)
- ✅ Bulk JSON + CSV export with current filters (`GET /api/documents/export?format=json|csv`)
- ✅ OCR fallback via Gemini 2.5 Flash vision for image files and image-only PDFs
- ✅ `processed_with` field surfaces which model handled each doc

## Backlog (Prioritized)
### P0
- _(none — MVP fully functional)_

### P1
- Image OCR (Tesseract or Gemini Nano Banana fallback) for scanned-image documents
- Bulk export of extracted JSON (CSV / JSONL)
- Webhook on document completion for downstream integrations
- Team workspaces (multi-user with roles: admin / reviewer / viewer)

### P2
- Custom extraction schemas per organisation
- Side-by-side diff for policy versions
- Q&A chat over uploaded documents (RAG)
- SSO / SAML
- Rate limiting on auth endpoints
- 201/204 HTTP status alignment for REST correctness
- Stripe billing for paid plans

## Next Action Items
1. Capture user feedback on landing copy & dashboard density
2. Implement bulk JSON export (high value for ops teams)
3. Add OCR fallback for image-only PDFs
4. Plan revenue → wire Stripe pricing tiers (Starter free, Team $199/mo, Enterprise custom)
