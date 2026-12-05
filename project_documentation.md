# Mailmate-AI — Complete Project Documentation

> **Project Type:** Full-Stack Generative AI Email Assistant  
> **Architecture:** Layered Clean Architecture (FastAPI + SQLAlchemy + Groq Cloud + React/Vite/Tailwind)

---

## 1. Project Overview

**Mailmate-AI** is an AI-powered email workspace that helps users draft, rewrite, summarize, and polish emails while keeping full persistence of saved drafts and an audit log of AI operations.

### Implemented Capabilities
- **AI Email Generation** (`POST /api/v1/generate`) — Drafts a subject line and body from a prompt, tone, optional context, and recipient.
- **Email Rewriting** (`POST /api/v1/rewrite`) — Rewrites an existing email into a target tone with optional custom instructions.
- **Email Summarization** (`POST /api/v1/summarize`) — Produces a concise summary, bulleted key points, and action items.
- **Grammar & Clarity Improvement** (`POST /api/v1/improve`) — Fixes grammar, spelling, and clarity while listing improvements made.
- **Saved Drafts Management** (`/api/v1/drafts`) — Full CRUD (Create, List with pagination, View, Partial Update, Delete with confirmation).
- **Operation History** (`/api/v1/history`) — Read-only audit log of completed AI operations with `draft_id` filtering and detail inspection.

---

## 2. Technology Stack

| Layer | Technology / Library | Purpose |
| :--- | :--- | :--- |
| **Frontend UI** | React 19, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`) | Component-based SPA and utility-first styling |
| **Routing & HTTP** | React Router v7, Axios | Client-side navigation and centralized API client |
| **Backend API** | Python 3.12, FastAPI (`0.115.6`), Uvicorn (`0.34.0`) | Async-capable REST API and OpenAPI docs |
| **Validation & Config** | Pydantic v2 (`2.10.4`), `pydantic-settings` (`2.7.1`) | Request/response schemas and typed `.env` loading |
| **Database & ORM** | SQLAlchemy 2.0 (`2.0.36`), SQLite3 (dev), `psycopg2-binary` (prod) | Portable ORM models and connection management |
| **Generative AI** | Groq Cloud SDK (`groq==1.7.0`) | Low-latency LLM inference |
| **Testing & Linting** | Pytest (`8.3.4`), HTTPX (`0.28.1`), ESLint 9 | Unit/API/integration tests and JS linting |
| **Deployment Config** | Render (`render.yaml`), Vercel (`frontend/vercel.json`) | Production hosting configuration |

---

## 3. Complete Project Structure

```text
Mailmate-AI/
├── .gitignore
├── README.md
├── render.yaml                         # Render web service + PostgreSQL blueprint
├── backend/
│   ├── .env.example                    # Placeholder backend env vars
│   ├── .env                            # Local backend env vars (gitignored)
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                     # FastAPI app factory, lifespan, routers
│   │   ├── core/
│   │   │   ├── config.py               # Settings (SecretStr, CORS parser)
│   │   │   ├── exceptions.py           # AppException & global JSON handlers
│   │   │   ├── logging.py              # Uniform stdout logging
│   │   │   └── security.py             # CORS & ASGI RequestSizeLimitMiddleware
│   │   ├── db/
│   │   │   ├── base.py                 # DeclarativeBase & portable UTCDateTime
│   │   │   ├── session.py              # Engine, PRAGMA foreign_keys, get_db()
│   │   │   └── models/
│   │   │       ├── email_draft.py      # EmailDraft ORM model
│   │   │       └── email_history.py    # EmailHistory ORM model
│   │   ├── repositories/
│   │   │   ├── draft_repository.py     # Draft CRUD + count_all()
│   │   │   └── history_repository.py   # History create/query + count_all()
│   │   ├── ai/
│   │   │   ├── client.py               # GroqClient wrapper (timeouts/retries/errors)
│   │   │   ├── guardrails.py           # Sanitization & XML tag delimiters
│   │   │   ├── parser.py               # JSON extraction & validation
│   │   │   └── prompts.py              # Centralized Priority 1 prompt builders
│   │   ├── services/
│   │   │   ├── draft_service.py        # Draft & history business logic
│   │   │   └── email_ai_service.py     # Orchestrates AI pipeline + history
│   │   ├── schemas/
│   │   │   ├── common.py               # HealthResponse & ErrorResponse
│   │   │   ├── draft.py                # Draft/History request & response schemas
│   │   │   └── email_ai.py             # AI operation request & response schemas
│   │   └── api/
│   │       ├── deps.py                 # FastAPI Depends() providers
│   │       └── routes/
│   │           ├── health.py           # GET /api/v1/health
│   │           ├── drafts.py           # /api/v1/drafts & /api/v1/history
│   │           └── email_ai.py         # /api/v1/generate, rewrite, summarize, improve
│   └── tests/
│       ├── conftest.py                 # Isolated in-memory SQLite & TestClient
│       ├── unit/                       # Repository, service, and AI layer tests
│       └── api/                        # Endpoint, middleware, and error tests
└── frontend/
    ├── .env.example
    ├── .env                            # Local VITE_API_BASE_URL (gitignored)
    ├── vercel.json                     # Vercel SPA rewrite rules
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── api/
        │   ├── client.js               # Axios instance & ApiError normalizer
        │   └── emailApi.js             # All /api/v1 endpoint functions
        ├── hooks/
        │   ├── useEmailWorkspace.js    # Workspace state & validation
        │   ├── useDrafts.js            # Draft CRUD & pagination state
        │   └── useHistory.js           # History pagination & draft_id filter
        ├── layouts/
        │   └── AppLayout.jsx           # Header, nav links, API health badge
        ├── routes/
        │   └── AppRoutes.jsx           # /, /drafts, /history, * routes
        ├── components/
        │   ├── CopyButton.jsx
        │   ├── StatusBadge.jsx
        │   ├── common/                 # AlertBanner, ConfirmDialog, Pagination
        │   ├── workspace/              # OperationSelector, WorkspaceForm, ResultPanel
        │   ├── drafts/                 # DraftModal (Create/View/Edit)
        │   └── history/                # HistoryDetailModal
        └── pages/                      # WorkspacePage, DraftsPage, HistoryPage, NotFoundPage
```

---

## 4. Backend Architecture & How Each Layer Works

```mermaid
flowchart TD
    Client["React Frontend (Vite / Vercel)"] -->|HTTP JSON| MW["Security Middleware (CORS & Size Limit)"]
    MW --> API["API Layer (FastAPI Routes + Pydantic Schemas)"]
    API -->|Depends| Svc["Service Layer (EmailAIService / DraftService)"]
    Svc --> Repo["Repository Layer (DraftRepository / HistoryRepository)"]
    Svc --> AI["AI Layer (Guardrails, Prompts, GroqClient, Parser)"]
    Repo --> DB["Database Layer (SQLAlchemy 2.0 -> SQLite / PostgreSQL)"]
    AI --> Groq["Groq Cloud API"]
```

1. **Core Layer (`app/core/`)**
   - `config.py`: Loads `.env` into a cached `Settings` object (`@lru_cache`). `GROQ_API_KEY` uses `SecretStr` so it is masked as `**********` in logs/reprs. `CORS_ORIGINS` accepts both JSON arrays and comma-separated strings.
   - `security.py`: Configures `CORSMiddleware` and an ASGI `RequestSizeLimitMiddleware` that enforces `MAX_REQUEST_SIZE_BYTES` (default 1 MB) on both `Content-Length` headers and chunked/streamed bodies.
   - `exceptions.py`: Defines `AppException` (`BadRequestError` `400`, `NotFoundError` `404`, `ExternalServiceError` `502`) and global handlers that always return a uniform `ErrorResponse` JSON without leaking internal stack traces.

2. **Database & Repository Layer (`app/db/`, `app/repositories/`)**
   - `session.py`: `normalize_database_url()` converts Render's `postgres://` to `postgresql://`. For SQLite only, it sets `check_same_thread=False` and runs `PRAGMA foreign_keys=ON` on every connection. `get_db()` yields a session, rolls back on any exception, and closes it in `finally`.
   - `base.py`: Defines `UTCDateTime(TypeDecorator)` so timestamps are stored in UTC and always returned as timezone-aware UTC `datetime` objects in both SQLite and PostgreSQL.
   - `DraftRepository` & `HistoryRepository`: Encapsulate all SQLAlchemy `select()` queries, total record `count_all()`, and explicit `commit()`/`rollback()` handling.

3. **AI Layer (`app/ai/`)**
   - `guardrails.py`: Strips control characters, enforces character limits, flags prompt-injection heuristics, and wraps user text in XML-style tags (`<user_request>`, `<user_email>`, `<user_instructions>`) with closing-tag escaping.
   - `prompts.py`: Centralizes system/user prompt builders for `generate`, `rewrite`, `summarize`, and `improve`, instructing the LLM to return strict JSON and treat delimited tags strictly as data.
   - `client.py`: `GroqClient` wraps the official `groq` SDK with configured timeouts and retries, mapping `APITimeoutError`, `RateLimitError`, `AuthenticationError`, `APIConnectionError`, and `APIStatusError` to `ExternalServiceError` (`502`) without exposing secrets.
   - `parser.py`: Extracts and validates JSON objects from model output (stripping optional markdown code fences).

4. **Service & API Layer (`app/services/`, `app/api/`)**
   - Route handlers are thin and delegate everything to `DraftService` or `EmailAIService` via FastAPI `Depends()`.
   - `EmailAIService` validates optional `draft_id` existence *before* calling Groq, and only writes to `EmailHistory` *after* Groq succeeds and JSON validation passes—failed AI calls never create misleading history rows.

---

## 5. Database Schema & Relationship

```mermaid
erDiagram
    EMAIL_DRAFTS ||--o{ EMAIL_HISTORY : "has many (ON DELETE SET NULL)"
    EMAIL_DRAFTS {
        int id PK
        string title
        string subject
        text body
        string recipient
        string tone
        string category
        string status
        datetime created_at
        datetime updated_at
    }
    EMAIL_HISTORY {
        int id PK
        int draft_id FK
        string operation
        text input_text
        text output_text
        string model_used
        text metadata_json
        datetime created_at
    }
```

- Deleting a draft triggers `ON DELETE SET NULL` in the database, preserving AI operation history as standalone records (`draft_id = NULL`).

---

## 6. End-to-End Request Workflows

### A. AI Operation Workflow (e.g., `POST /api/v1/generate`)

```mermaid
sequenceDiagram
    actor User
    participant UI as WorkspacePage + useEmailWorkspace
    participant API as FastAPI (/api/v1/generate)
    participant Svc as EmailAIService
    participant AI as Guardrails + Prompts + GroqClient
    participant DB as HistoryRepository (SQLite/Postgres)

    User->>UI: Enter prompt, tone, click Generate
    UI->>UI: Client-side validation & set isLoading=true
    UI->>API: POST /api/v1/generate
    API->>Svc: Validate Pydantic schema & inject service
    Svc->>AI: Sanitize input, build delimited prompt, call Groq
    AI-->>Svc: JSON {subject, body} + model_used
    Svc->>DB: Save EmailHistory record
    DB-->>Svc: history_id
    Svc-->>API: GenerateEmailResponse
    API-->>UI: 200 OK JSON
    UI-->>User: Render subject, body, copy buttons, history_id
```

### B. Drafts & History Workflow
- **Drafts (`/drafts`):** `useDrafts` calls `listDrafts({ skip, limit })`, `createDraft`, `getDraft`, `updateDraft` (sending only modified fields via `PATCH`), and `deleteDraft` (guarded by `ConfirmDialog`).
- **History (`/history`):** `useHistory` calls `listHistory({ draftId, skip, limit })`. Users can filter by `draft_id` and inspect full `input_text`, formatted `output_text`, `metadata_json`, and `model_used` in `HistoryDetailModal`.

---

## 7. Complete API Reference (`/api/v1`)

| Method | Endpoint | Purpose | Success Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Service health & environment metadata | `200 OK` |
| `POST` | `/api/v1/generate` | Generate email subject & body | `200 OK` |
| `POST` | `/api/v1/rewrite` | Rewrite email in target tone | `200 OK` |
| `POST` | `/api/v1/summarize` | Summarize email + key points + action items | `200 OK` |
| `POST` | `/api/v1/improve` | Fix grammar & clarity + changes summary | `200 OK` |
| `POST` | `/api/v1/drafts` | Create a saved draft | `201 Created` |
| `GET` | `/api/v1/drafts` | List drafts (`skip`, `limit`, total `count`) | `200 OK` |
| `GET` | `/api/v1/drafts/{draft_id}` | Get a draft by ID | `200 OK` |
| `PATCH` | `/api/v1/drafts/{draft_id}` | Partially update a draft | `200 OK` |
| `DELETE` | `/api/v1/drafts/{draft_id}` | Delete a draft | `204 No Content` |
| `GET` | `/api/v1/history` | List AI history (`draft_id`, `skip`, `limit`, `count`) | `200 OK` |

---

## 8. Verification & Quality Status

- **Backend Automated Tests (Pytest):** **49 passed** (unit tests for repositories, rollbacks, services, AI client error mapping, guardrails, prompt builders, and API integration tests).
- **Frontend Linting (ESLint):** **0 errors, 0 warnings**.
- **Frontend Production Build (Vite):** **122 modules transformed**, clean `dist/` bundle.
- **Live Integration:** Local FastAPI (`http://127.0.0.1:8000`) and Vite (`http://127.0.0.1:5173`) verified with live Groq Cloud inference on `Generate`, `Rewrite`, `Summarize`, and `Improve`.

> [!NOTE]
> Remember to keep `GROQ_MODEL` in `backend/.env` set to a model enabled on your Groq account (e.g., `openai/gpt-oss-20b`), since `Settings` caches `.env` at server startup and `llama-3.3-70b-versatile` is not enabled on your current Groq account.
