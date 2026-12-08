# Mailmate-AI

**Mailmate-AI** is an intelligent, full-stack multilingual email workspace powered by **Groq Cloud** (`llama-3.3-70b-versatile`). It helps students, professionals, and teams draft, summarize, improve, and organize emails with user-isolated history and draft management.

---

## Problem & Solution

Writing clear, well-structured emails in different tones and languages—or extracting action items from long threads—takes time and effort. Mailmate-AI provides a focused, accessible web workspace where authenticated users can:

- **Generate** two genuinely distinct email alternatives from a short prompt, choose one, edit it inline, or refine it with follow-up instructions.
- **Summarize** long emails or threads into an overview, bulleted key points, and action items.
- **Improve** existing drafts for grammar, clarity, and flow with a summary of changes made.
- **Enhance prompts**, dictate via **voice input**, start from **built-in templates**, and manage **drafts** and **operation history** securely per account.

---

## Key Features

- **Distinct Workspace Modes:** Mode-specific visual identities for **Generate** (`#5A3B9C`), **Summarize** (`#3476B9`), and **Improve** (`#003B5C`) on an Accessible Neutral foundation.
- **Two-Alternative Generation & Refinement:** Generates two distinct options, supports inline subject/body editing with live word/character counts, and offers contextual regeneration.
- **Prompt Enhancement & Undo:** Expands rough prompts in-place while preserving a one-click Undo snapshot.
- **Voice Input (Web Speech API):** Browser-based speech-to-text dictation in the Generate workspace across 6 languages.
- **Multilingual Output:** Supports **English**, **Hindi**, **Telugu**, **Spanish**, **French**, and **German**.
- **Email Templates:** Built-in templates (Leave Request, Internship Application, Job Application, Meeting Request, and more) with single-output personalization.
- **Drafts & Operation History:** Full CRUD for drafts and searchable/filterable history with per-user data isolation.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, Tailwind CSS 4, React Router 7, Axios |
| **Backend** | FastAPI 0.115.6, Pydantic v2, SQLAlchemy 2.0, Uvicorn 0.34.0 |
| **AI Inference** | Groq Python SDK (`llama-3.3-70b-versatile`, JSON mode) |
| **Auth & Security** | Argon2id (`argon2-cffi`), JWT (`pyjwt`, HS256), CORS & Request Size Middleware |
| **Database** | SQLite (local development) / PostgreSQL via `psycopg2-binary` (production) |
| **Testing & Lint** | Pytest 8.3.4, FastAPI `TestClient`, ESLint 9, `node --test` |

---

## High-Level Architecture

```
React SPA (Vercel) ──HTTPS + Bearer JWT──▶ FastAPI API (/api/v1/*) (Render)
                                               │
                                               ├──▶ Groq Cloud API (llama-3.3-70b-versatile)
                                               └──▶ SQLAlchemy ORM ──▶ SQLite / PostgreSQL
```

---

## Local Setup

### Prerequisites
- **Node.js** 18+ and **npm**
- **Python** 3.12+
- A **Groq Cloud API key**

### 1. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env and set GROQ_API_KEY and JWT_SECRET_KEY

uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
# Ensure VITE_API_BASE_URL=http://127.0.0.1:8000

npm run dev
```

Open `http://localhost:5173` in your browser. Interactive API docs are available at `http://127.0.0.1:8000/docs`.

---

## Environment Variables

Template files are provided at [`backend/.env.example`](backend/.env.example) and [`frontend/.env.example`](frontend/.env.example).

- **Backend (`backend/.env`):** `APP_ENV`, `DATABASE_URL`, `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_TIMEOUT_SECONDS`, `GROQ_MAX_RETRIES`, `GROQ_TEMPERATURE`, `GROQ_MAX_TOKENS`, `JWT_SECRET_KEY`, `JWT_ALGORITHM`, `JWT_ACCESS_TOKEN_EXPIRE_MINUTES`, `CORS_ORIGINS`, `MAX_REQUEST_SIZE_BYTES`.
- **Frontend (`frontend/.env`):** `VITE_API_BASE_URL` (no API keys or secrets are ever placed in frontend env files).

---

## Project Structure

```text
Mailmate-AI/
├── backend/
│   ├── app/
│   │   ├── ai/             # Groq client, prompt builders, guardrails, JSON parser, languages
│   │   ├── api/            # FastAPI dependencies and /api/v1 routes
│   │   ├── core/           # Settings, Argon2/JWT auth, exceptions, logging, security middleware
│   │   ├── db/             # SQLAlchemy engine, session, legacy SQLite migration, ORM models
│   │   ├── repositories/   # User-scoped data access (users, drafts, history)
│   │   ├── schemas/        # Pydantic v2 request/response models
│   │   └── services/       # Auth, Drafts/History, and AI orchestration services
│   ├── tests/              # Pytest unit and API integration tests
│   ├── .env.example
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/            # Axios client + auth and email/draft/history API wrappers
│   │   ├── components/     # Auth, common, drafts, history, and workspace UI components
│   │   ├── context/        # AuthContext (JWT session lifecycle)
│   │   ├── data/           # Built-in email templates
│   │   ├── hooks/          # useEmailWorkspace, useDrafts, useHistory, useVoiceRecognition
│   │   ├── layouts/        # AppLayout (sticky header & navigation)
│   │   ├── pages/          # Workspace, Templates, Drafts, History, Login, Register, NotFound
│   │   ├── routes/         # ProtectedRoute & PublicOnlyRoute
│   │   └── utils/          # Theme tokens, filters, stats, voice/template helpers + *.test.js
│   ├── .env.example
│   ├── package.json
│   └── vercel.json
├── render.yaml
├── project_documentation.md
└── README.md
```

---

## Testing

```bash
# Backend unit + API integration tests (106 tests)
cd backend
pytest -q

# Frontend linting, production build, and utility tests (33 tests)
cd frontend
npm run lint
npm run build
node --test src/utils/*.test.js
```

---

## Deployment Overview

- **Frontend (Vercel):** Configured via [`frontend/vercel.json`](frontend/vercel.json) (`npm run build` -> `dist/`, SPA rewrite to `/index.html`). Set `VITE_API_BASE_URL` to your deployed backend URL.
- **Backend & Database (Render):** Defined in [`render.yaml`](render.yaml) with a Python web service (`rootDir: backend`, health check `/api/v1/health`) and a managed PostgreSQL database (`mailmate-ai-db`). Note: `render.yaml` currently uses `uvicorn app.main:app --host 0.0.0.0 --port $PORT`; if deploying with Gunicorn + ASGI workers (`gunicorn app.main:app -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:$PORT`), add `gunicorn` to `backend/requirements.txt`.

---

## Security & Privacy

- **Password Hashing:** Argon2id (`argon2-cffi`) with automatic verification.
- **Stateless Auth:** HS256 JWT bearer tokens; `JWT_SECRET_KEY` is required in production (`APP_ENV=production`).
- **Strict Data Isolation:** All drafts, history records, and AI operations are scoped to `current_user.id` at both service and repository layers.
- **Prompt & Request Guardrails:** Input sanitization, prompt-injection detection, untrusted content XML wrapping, configurable request size limit (`1 MB` default), and strict CORS origin allowlisting.
- **Zero Frontend Secrets:** Groq API keys and JWT secrets live exclusively on the backend.

---

## Full Technical Documentation

For complete architecture diagrams, API specifications, database schemas, AI prompt/parsing internals, and deployment guides, see **[`project_documentation.md`](project_documentation.md)**.
