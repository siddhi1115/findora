# FINDORA — Smart Campus Lost & Found

**AWS Archathon 2026 · Problem Statement PS-06 · Team ABHEDYA**

FINDORA reunites students with lost belongings through multimodal AI matching,
private ownership claims, and a human-admin recovery workflow. It runs fully
offline with no AWS account, and upgrades transparently when optional CLIP,
FAISS, or Amazon Bedrock integrations are available.

> **AI assists. Admins decide.** Matching never grants ownership. Only a campus
> administrator can approve a claim, and claim evidence is visible to admins only.

---

## Live demo

| Service | URL |
| --- | --- |
| Frontend (Vercel) | _added after deployment_ |
| Backend API (Render) | _added after deployment_ |
| API docs (Swagger) | `<backend-url>/docs` |

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@findora.edu` | `Admin@123` |
| Student | `student@findora.edu` | `Student@123` |
| Student | `priya@findora.edu` | `Student@123` |
| Student | `rohan@findora.edu` | `Student@123` |
| Student | `neha@findora.edu` | `Student@123` |

The database seeds itself on first boot with demo users, 14 reports, generated
sample images, matches and claims (pending, approved and rejected examples).

---

## What it does

### Student workspace
- Report a **lost** or **found** item with name, category, description, photo,
  location and date/time.
- Browse, search and filter every campus report.
- See the **top 5 potential matches** with total score and the 40/30/20/10
  component breakdown (image, text, location, time).
- Submit a **private ownership claim** with identifying evidence; other students
  never see the answer.
- Track claim decisions and in-app notifications.
- View the AI transparency page showing which engines are actually active.

### Admin control room
- Campus recovery overview and status mix.
- Review private claim evidence, optionally generate AI verification prompts,
  approve or reject with a note visible to the claimant.
- Manage reports, change status, recompute matches, and confirm in-person
  recovery.
- AI suggestions are labelled as suggestions; approval is always human.

### Matching engine
- Compares **LOST vs FOUND only** (never lost-vs-lost or found-vs-found).
- Weighted score: **image 40% · text 30% · location 20% · time 10%**
  (normalised defensively; configurable through environment variables).
- Recomputes persisted matches whenever a report is created or edited.
- Uses CLIP + FAISS when installed and allowed, otherwise clearly labelled
  perceptual/lexical fallbacks with NumPy cosine retrieval. The UI and
  `/api/system/status` always report the engine that actually ran.

---

## Architecture

```
frontend/  React 18 + Vite + Tailwind CSS + React Router + Lucide
backend/   FastAPI + SQLAlchemy + SQLite + Pillow + NumPy
           ├─ routers/   auth, reports, claims, dashboard, notifications, admin, ai
           ├─ services/  embeddings, vector_store, matching, detection, ai helpers
           └─ seed.py    idempotent demo data + generated sample images
render.yaml        Render Blueprint (FastAPI web service)
frontend/vercel.json  Vercel SPA config
```

### Security model
- PBKDF2-SHA256 password hashing and signed HS256 JWTs using the Python
  standard library (no native auth build steps required).
- Role-based access (`student` / `admin`).
- Claim evidence, contact phone and admin notes are returned only to admins.
- Student report payloads expose only aggregate claim state (`claims_count`,
  `has_claimed`) — never claim answers.
- CORS allow-list for local development plus an optional regex for hosted
  previews (`CORS_ORIGIN_REGEX`).

### Optional AWS-ready adapters
The MVP stores images on local disk behind a modular interface. The following
integrations are scaffolded/documented and disabled by default: Cognito, API
Gateway, Lambda, S3, DynamoDB, EventBridge, Step Functions, SageMaker, Bedrock,
OpenSearch, SNS/SES. No credentials are required locally.

---

## Run locally

### Prerequisites
- Python 3.11+ (tested on 3.12 and 3.14)
- Node.js 18+ (tested on 24)

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1        # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env              # macOS/Linux: cp .env.example .env
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API: <http://127.0.0.1:8000>
- Swagger docs: <http://127.0.0.1:8000/docs>
- Health: <http://127.0.0.1:8000/api/health>
- The SQLite database (`backend/findora.db`) and demo images seed automatically.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173>. Vite proxies `/api` and `/uploads` to the backend.

### Tests

```powershell
cd backend
python -m pytest -q
```

---

## Configuration

Copy `backend/.env.example` to `backend/.env`. Key variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `SECRET_KEY` | dev-only value | JWT signing key (use a long random value in production) |
| `DATABASE_URL` | `sqlite:///./findora.db` | SQLAlchemy database URL |
| `UPLOAD_DIR` | `uploads` | Local image storage directory |
| `SEED_DEMO_DATA` | `true` | Seed demo data when the database is empty |
| `CORS_ORIGINS` | localhost origins | Comma-separated allowed origins |
| `CORS_ORIGIN_REGEX` | empty | Regex for hosted frontends, e.g. `https://.*\.vercel\.app` |
| `MATCH_WEIGHT_IMAGE/TEXT/LOCATION/TIME` | `0.40/0.30/0.20/0.10` | Matching weights |
| `EMBEDDING_BACKEND` | `auto` | `auto`, `clip`, or `fallback` |
| `ALLOW_MODEL_DOWNLOAD` | `false` | Allow CLIP weight download |
| `ENABLE_FAISS` | `auto` | Enable FAISS retrieval when installed |
| `ENABLE_BEDROCK` | `false` | Enable Amazon Bedrock suggestions |

Install optional AI upgrades only when wheels are available:

```powershell
pip install -r requirements-ai.txt
```

---

## Deploy: Render (backend) + Vercel (frontend)

The repository includes `render.yaml` and `frontend/vercel.json`.

### 1. Backend on Render
1. Push this repository to GitHub (public is simplest).
2. Render Dashboard → **New → Blueprint** → select the repository.
3. Render reads `render.yaml`, creates `findora-api`, installs
   `backend/requirements.txt` and runs FastAPI on `$PORT`.
4. Copy the service URL, e.g. `https://findora-api.onrender.com`.
5. Confirm `https://<service>.onrender.com/api/health` returns `{"status":"ok"}`.

`SECRET_KEY` is generated by Render. `CORS_ORIGIN_REGEX` already allows
`https://*.vercel.app` previews.

### 2. Frontend on Vercel
```powershell
cd frontend
npx vercel login
npx vercel --prod `
  --build-env VITE_API_URL=https://<service>.onrender.com/api `
  --build-env VITE_ASSET_URL=https://<service>.onrender.com
```
Or import the repo in the Vercel dashboard, set the project root to `frontend`,
and add the two environment variables above for Production/Preview.

### Notes on Render free tier
- The filesystem is ephemeral: SQLite data and uploaded images reset when the
  service restarts or redeploys, then the seeder recreates the demo dataset.
  This is fine for a judged demo. For durable data, attach a Render disk, point
  `DATABASE_URL`/`UPLOAD_DIR` at it, or switch to the documented S3 adapter.
- Free services sleep after inactivity; the first request may take ~30–60s.

---

## API summary

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Student registration |
| `POST` | `/api/auth/login` | JWT login |
| `GET` | `/api/auth/me` | Current profile |
| `GET` | `/api/reports` | Browse/search/filter reports |
| `POST` | `/api/reports` | Create report (multipart, optional image) |
| `GET` | `/api/reports/{id}` | Report detail |
| `GET` | `/api/reports/{id}/matches` | Top matches + component scores |
| `POST` | `/api/reports/{id}/recompute` | Recompute matches |
| `POST` | `/api/reports/{id}/claims` | Submit private claim |
| `GET` | `/api/claims/mine` | My claims |
| `GET` | `/api/dashboard/student` | Student dashboard |
| `GET` | `/api/admin/stats` | Admin overview |
| `GET` | `/api/admin/claims` | Claim queue |
| `GET` | `/api/admin/claims/{id}` | Private claim detail |
| `POST` | `/api/admin/claims/{id}/approve` | Approve ownership |
| `POST` | `/api/admin/claims/{id}/reject` | Reject claim |
| `PATCH` | `/api/admin/reports/{id}` | Update report status |
| `POST` | `/api/admin/reports/{id}/recover` | Confirm recovery |
| `POST` | `/api/ai/verification-questions` | Suggested verification prompts |
| `GET` | `/api/system/status` | Actual AI engine status |

Full interactive documentation is served at `/docs`.

---

## Limitations & roadmap
- Local-disk image storage is intentional for the MVP; the S3 adapter slot is
  prepared in configuration.
- The fallback image embedder is perceptual, not CLIP. It is always labelled
  "fallback" in the UI and API; install `requirements-ai.txt` and set
  `ALLOW_MODEL_DOWNLOAD=true` to enable real CLIP.
- Bedrock descriptions/questions fall back to deterministic rules without AWS
  credentials.
- Next: managed Postgres/DynamoDB, S3 uploads, EventBridge/Step Functions
  recovery orchestration, Cognito SSO and OpenSearch discovery.
