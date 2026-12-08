# Mailmate-AI — Complete Technical Documentation

## 1. Project Overview

**Mailmate-AI** is a full-stack, authenticated AI email workspace built with **React 19** on the frontend and **FastAPI** on the backend, powered by **Groq Cloud** (`llama-3.3-70b-versatile`). It enables registered users to generate two distinct email alternatives from a short prompt, personalize emails from built-in templates, summarize long email threads, improve grammar and clarity, enhance rough prompts, dictate prompts via browser voice recognition, and manage saved drafts and operation history with strict per-user data isolation.

---

## 2. Problem Statement

Drafting clear, context-appropriate emails across academic, professional, and personal scenarios—especially across multiple languages and tones—is repetitive and error-prone. Users also frequently need to distill long email threads into actionable points or polish rough drafts without altering their original intent or facts. Existing generic chat interfaces lack structured email workflows, dual-alternative comparison, persistent draft management, and isolated per-user audit history.

Mailmate-AI solves this by providing a purpose-built, structured email workspace with deterministic JSON AI contracts, prompt-injection guardrails, inline editing, live text statistics, and user-scoped persistence.

---

## 3. Objectives and Scope

### Objectives
- Provide an intuitive, accessible workspace for **Generate**, **Summarize**, and **Improve** operations with distinct visual mode identities.
- Offer **two genuinely distinct email alternatives** per generation, allowing users to compare, select, edit inline, and refine with follow-up instructions.
- Support **multilingual generation and summarization** across 6 languages (`English`, `Hindi`, `Telugu`, `Spanish`, `French`, `German`).
- Provide **prompt enhancement** (with Undo), **voice dictation** (Web Speech API), and **12 built-in email templates**.
- Enforce **strict per-user authentication and authorization** using Argon2id password hashing and HS256 JWT tokens.
- Support **local SQLite development** and **production PostgreSQL + Render + Vercel deployment**.

### Scope
- **Included (Implemented):** User registration/login/session persistence, Workspace AI operations (Generate, Summarize, Improve), Prompt Enhancement, Voice Input, Templates, Drafts CRUD, History audit log with search/filter/delete, input guardrails, and automated backend/frontend test suites.
- **Excluded (Out of Scope):** Direct SMTP/IMAP email sending, OAuth/SSO login, password-reset email delivery, and real-time multi-user collaboration.

---

## 4. Functional Requirements

| ID | Requirement | Status |
| --- | --- | --- |
| FR-01 | Users can register, log in, view their profile, and log out using JWT authentication. | Implemented |
| FR-02 | Authenticated users can generate **two distinct email alternatives** from a prompt, tone, length, and language. | Implemented |
| FR-03 | Users can select one alternative, edit its subject/body inline, view live word/character counts, and refine it via contextual regeneration. | Implemented |
| FR-04 | Users can enhance a rough Generate prompt in-place and revert via **Undo**. | Implemented |
| FR-05 | Users can dictate Generate prompts via browser **Voice Input** in any of the 6 supported languages. | Implemented |
| FR-06 | Users can generate a single personalized email from 12 built-in **Email Templates** and open it in the Workspace. | Implemented |
| FR-07 | Users can **Summarize** emails into a summary, key points, and action items (`Brief` or `Detailed`) and save as a draft. | Implemented |
| FR-08 | Users can **Improve** email grammar and clarity while preserving original language and intent, with a list of changes made. | Implemented |
| FR-09 | Users can create, list, view, edit, and delete **Email Drafts** (`email_drafts`). | Implemented |
| FR-10 | Users can view, search, filter (by operation, date range, or History ID), inspect, and delete **Operation History** (`email_history`). | Implemented |

---

## 5. Non-Functional Requirements

- **Security:** Passwords hashed with Argon2id; stateless HS256 JWT bearer authentication; prompt-injection detection and XML untrusted-content wrapping; request body size limit (`1,048,576` bytes default); strict CORS origin allowlisting; zero secrets in frontend code.
- **Reliability:** Groq client timeout (`30.0s` default) and SDK retries (`2` default), plus a controlled single retry in `generate_email` when LLM output fails JSON parsing or 2-alternative validation.
- **Performance:** Vite production bundling with Tailwind CSS v4; paginated `/drafts` and `/history` APIs; SQLAlchemy connection pool pre-ping (`pool_pre_ping=True`).
- **Usability & Accessibility:** Accessible Neutral global theme (`#f6f8f9` canvas, `#ffffff` cards, `#263238` ink) paired with distinct mode accent colours, keyboard-accessible modals (`Escape` to close), and responsive mobile/desktop layouts.
- **Maintainability:** Layered backend architecture (Routes → Services → Repositories → Models/AI) and centralized frontend hooks, API clients, and theme tokens.

---

## 6. Complete Feature Description

### 6.1 Authentication and User Registration
- Implemented in `AuthContext.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`, `authApi.js`, and backend `auth.py` / `auth_service.py`.
- Registration (`POST /api/v1/auth/register`) normalizes email (trimmed lowercase), validates password length (`>= 8`, `<= 128`), hashes with Argon2id, creates a `User` row, and returns a JWT access token + `UserResponse`.
- Login (`POST /api/v1/auth/login`) verifies credentials and returns a JWT token.
- Frontend stores the token in `localStorage` (`mailmate_access_token`), validates it on startup via `GET /api/v1/auth/me`, and clears session state on `401` via a `mailmate:unauthorized` window event.

### 6.2 Email Generation with Two Alternatives
- Implemented in `useEmailWorkspace.js`, `WorkspaceForm.jsx`, `ResultPanel.jsx`, and backend `email_ai_service.py`.
- Accepts `prompt` (1–10,000 chars), `tone` (`professional`, `formal`, `friendly`, `concise`, `academic`, `persuasive`), `language`, `length` (`Small`, `Medium`, `Large`), and optional `context`, `recipient`, `draft_id`.
- Returns **two distinct** `{subject, body}` alternatives and creates one `email_history` record.
- Selecting an alternative discards the unselected option in the UI, calls `POST /api/v1/generate/select` to persist the chosen option on the history entry, and opens the inline Subject/Body editor with live word/character statistics (`textStats.js`).
- **Contextual Regeneration:** Users can enter `modification_instructions` and call `POST /api/v1/generate/regenerate` to revise the selected email while updating the same `history_id`.

### 6.3 Email Summarization
- Implemented via `POST /api/v1/summarize`.
- Accepts `email_text` (1–20,000 chars), `language`, and `detail` (`Brief` or `Detailed`).
- Returns `summary`, `key_points` (list), and `action_items` (list).
- Users can copy the formatted bundle or save the summary directly as a draft using `formatSummaryAsDraft` (`summaryDraft.js`), which extracts an original `Subject:` header if present or falls back to `Email Summary`.

### 6.4 Email Improvement
- Implemented via `POST /api/v1/improve`.
- Accepts `email_text` (1–15,000 chars).
- Detects the input email language (`detect_email_language` in `languages.py`) and instructs Groq to preserve that language while fixing grammar, spelling, and clarity. Returns `improved_text` and `changes_summary`.

### 6.5 Prompt Enhancement
- Implemented via `POST /api/v1/enhance-prompt` and `promptEnhancement.js`.
- Transforms a rough Generate prompt into a clearer structured prompt **in-place** without creating history or draft records.
- Saves the pre-enhancement text in `undoSnapshot` so users can restore the original prompt with one click (**Undo**). When submitting, `getOriginalInputForSubmission` preserves the pre-enhancement prompt for the `CompactInputPreview` / `OriginalInputModal`.

### 6.6 Voice Input and Supported Languages
- Implemented in `useVoiceRecognition.js` and `voiceInput.js` using the browser's `SpeechRecognition` / `webkitSpeechRecognition` API.
- Scoped exclusively to the Workspace **Generate** mode.
- Supports **6 languages** mapped to BCP-47 tags: `English` (`en-US`), `Hindi` (`hi-IN`), `Telugu` (`te-IN`), `Spanish` (`es-ES`), `French` (`fr-FR`), and `German` (`de-DE`).
- Appends transcribed text to the prompt without auto-submitting, and maps browser permission/device/no-speech errors to friendly messages.

### 6.7 Email Templates
- Implemented in `TemplatesPage.jsx`, `emailTemplates.js`, `templatePrompt.js`, and `POST /api/v1/generate/template`.
- Provides **12 built-in templates**: Leave Request, Internship Application, Job Application, Meeting Request, Apology Email, Complaint Email, Thank You Email, Project Submission, Follow-up Email, Permission Request, Recommendation Request, and Event Invitation.
- Generates a single personalized email (`subject`, `body`, `template_name`, `history_id`) and navigates to Workspace with the result hydrated in `ResultPanel`.

### 6.8 Draft Management
- Implemented in `DraftsPage.jsx`, `DraftModal.jsx`, `useDrafts.js`, and `/api/v1/drafts` endpoints.
- Supports creating, listing (paginated), viewing, editing (`PATCH /api/v1/drafts/{draft_id}`), and deleting (`DELETE /api/v1/drafts/{draft_id}`) drafts with confirmation dialogs.

### 6.9 History, Search, Filtering, and Deletion
- Implemented in `HistoryPage.jsx`, `HistoryDetailModal.jsx`, `useHistory.js`, and `historyFilters.js`.
- Lists user-scoped `email_history` records with pagination (`GET /api/v1/history`).
- Supports server-side filtering by `history_id` or `draft_id`, plus client-side filtering by operation tab (`All`, `Generate`, `Summarize`, `Improve`), date range (`All time`, `Today`, `Last 7 days`, `Last 30 days`, `Custom range`), and full-text search across subject and content.
- Supports inspecting full input/output/metadata in `HistoryDetailModal` and deleting individual entries (`DELETE /api/v1/history/{history_id}`).

### 6.10 Language and Output-Length Controls
- **Languages (`languages.js` / `languages.py`):** `English` (default), `Hindi`, `Telugu`, `Spanish`, `French`, `German`.
- **Lengths (`generateOptions.js` / `email_ai.py`):** `Small` (50–90 words), `Medium` (100–170 words, default), `Large` (180–280 words).
- **Tones (`generateOptions.js`):** `professional`, `formal`, `friendly`, `concise`, `academic`, `persuasive`.

---

## 7. Complete Technology Stack

### Frontend (`frontend/package.json`)
| Package | Version | Purpose |
| --- | --- | --- |
| `react` | `^19.0.0` | UI library |
| `react-dom` | `^19.0.0` | DOM rendering |
| `react-router-dom` | `^7.1.5` | Client-side routing & protected routes |
| `axios` | `^1.7.9` | HTTP client with JWT & error interceptors |
| `vite` | `^6.1.0` | Build tool and dev server |
| `tailwindcss` | `^4.0.6` | Utility-first CSS (`@tailwindcss/vite` `^4.0.6`) |
| `eslint` | `^9.19.0` | Code linting (`@eslint/js`, `react-hooks`, `react-refresh`) |

### Backend (`backend/requirements.txt`)
| Package | Version | Purpose |
| --- | --- | --- |
| `fastapi` | `0.115.6` | Web framework and OpenAPI docs |
| `uvicorn[standard]` | `0.34.0` | ASGI server |
| `pydantic` | `2.10.4` | Request/response schema validation |
| `pydantic-settings` | `2.7.1` | Typed `.env` configuration |
| `sqlalchemy` | `2.0.36` | ORM and database engine/session management |
| `psycopg2-binary` | `2.9.10` | PostgreSQL driver for production |
| `groq` | `1.7.0` | Groq Cloud LLM SDK |
| `argon2-cffi` | `25.1.0` | Argon2id password hashing |
| `pyjwt` | `2.15.1` | HS256 JWT creation and verification |
| `pytest` | `8.3.4` | Backend unit & integration testing |
| `httpx` | `0.28.1` | HTTP client used by FastAPI `TestClient` |
| `python-dotenv` | `1.0.1` | Environment file utility |

---

## 8. System Architecture

```mermaid
flowchart LR
    User["User Browser"] --> React["React 19 SPA (Vite / Vercel)"]
    React -->|"HTTPS + Bearer JWT (/api/v1/*)"| Middleware["FastAPI Security Middleware (CORS + 1MB Limit)"]
    Middleware --> Routes["API v1 Routes (auth, email_ai, drafts, health)"]
    Routes --> Services["Service Layer (AuthService, EmailAIService, DraftService)"]
    Services --> Repos["Repository Layer (User, Draft, History)"]
    Repos --> DB[("SQLite (Dev) / PostgreSQL (Prod)")]
    Services --> AI["AI Layer (Guardrails, Prompts, GroqClient, JSON Parser)"]
    AI -->|"HTTPS JSON Mode"| Groq["Groq Cloud (llama-3.3-70b-versatile)"]
```

---

## 9. Frontend Architecture and Component Responsibilities

- **`src/main.jsx` & `src/App.jsx`**: Mounts `<BrowserRouter>`, `<AuthProvider>`, and `<AppRoutes />`.
- **`src/routes/AppRoutes.jsx`**:
  - `PublicOnlyRoute`: `/login`, `/register` (redirects authenticated users to `/`).
  - `ProtectedRoute`: `/` (`WorkspacePage`), `/templates` (`TemplatesPage`), `/drafts` (`DraftsPage`), `/history` (`HistoryPage`), `*` (`NotFoundPage`).
- **`src/layouts/AppLayout.jsx`**: Sticky dark teal header (`#244b45`) with `BrandLogo`, Garamond Bold uppercase `MAILMATE-AI` title, navigation tabs, user avatar, and Logout.
- **`src/context/AuthContext.jsx`**: Manages `user`, `isAuthenticated`, `isInitializing`, `sessionExpired`, `login`, `register`, and `logout`.
- **`src/api/`**:
  - `client.js`: Axios instance (`timeout: 35000`), injects `Authorization: Bearer <token>`, normalizes error payloads, and dispatches `mailmate:unauthorized` on `401`.
  - `authApi.js` & `emailApi.js`: Typed endpoint wrappers for auth, AI operations, drafts, history, and health.
- **`src/hooks/`**:
  - `useEmailWorkspace.js`: Central state machine for Workspace mode switching, prompt enhancement/undo, submission, alternative selection, contextual regeneration, and Save as Draft.
  - `useVoiceRecognition.js`: Web Speech API lifecycle and error mapping.
  - `useDrafts.js` & `useHistory.js`: Pagination, filtering, CRUD actions, and feedback state.
- **`src/components/workspace/`**:
  - `OperationSelector.jsx`, `OperationIcon.jsx`, `WorkspaceForm.jsx`, `ResultPanel.jsx`, `CompactInputPreview.jsx`, `OriginalInputModal.jsx`.
- **`src/utils/operationTheme.js` & `src/index.css`**:
  - Centralized `@theme` colour tokens and `getOperationTheme(operation)` mapping:
    - **Generate:** `#5A3B9C` (primary), `#E8DEFF` (soft), `#3B256B` (dark)
    - **Summarize:** `#3476B9` (primary), `#E8F1FC` (soft), `#24568B` (dark)
    - **Improve:** `#003B5C` (primary), `#E6F0F5` (soft), `#002940` (dark)

---

## 10. Backend Architecture and Module Responsibilities

- **`app/main.py`**: `create_app()` factory configuring logging, DB lifespan initialization (`init_db`), security middleware, exception handlers, and `/api/v1` router.
- **`app/core/`**:
  - `config.py`: Pydantic `Settings` loaded from `.env`.
  - `auth.py`: Argon2id hashing and PyJWT HS256 token creation/decoding.
  - `security.py`: `CORSMiddleware` and `RequestSizeLimitMiddleware` (checks `Content-Length` and streamed body chunks).
  - `exceptions.py`: Custom exceptions (`AppError`, `UnauthorizedError`, `NotFoundError`, `ConflictError`, `ValidationError`, `ExternalServiceError`) mapped to uniform `ErrorResponse` JSON.
  - `logging.py`: Structured logging setup.
- **`app/api/`**:
  - `deps.py`: Dependency injection for `db`, `settings`, `groq_client`, `current_user`, and services.
  - `routes/`: `health.py`, `auth.py`, `email_ai.py`, `drafts.py`.
- **`app/services/`**:
  - `auth_service.py`: Registration, login, profile retrieval.
  - `email_ai_service.py`: Guardrails, prompt building, Groq orchestration, JSON parsing, 2-alternative validation/retry, and history creation/updates.
  - `draft_service.py`: User-scoped draft CRUD and history listing/deletion.
- **`app/repositories/`**: `UserRepository`, `DraftRepository`, `HistoryRepository` (all queries filtered by `user_id`).
- **`app/ai/`**: `GroqClient` (`client.py`), `guardrails.py`, `languages.py`, `parser.py`, `prompts.py`.

---

## 11. API Design

All endpoints are prefixed with `/api/v1` (configured via `API_V1_PREFIX`). Protected endpoints require `Authorization: Bearer <token>`.

### Health & Authentication
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | Returns `{status, app_name, environment, version}`. |
| `POST` | `/api/v1/auth/register` | Public | Registers user (`email`, `password`, optional `full_name`) -> `201` `{access_token, token_type, user}`. |
| `POST` | `/api/v1/auth/login` | Public | Authenticates user (`email`, `password`) -> `200` `{access_token, token_type, user}`. |
| `GET` | `/api/v1/auth/me` | Bearer JWT | Returns current `UserResponse`. |

### AI Email Operations
| Method | Endpoint | Auth | Request Fields | Response Fields |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/enhance-prompt` | Bearer JWT | `prompt`, `tone`, `language`, `length` | `original_prompt`, `enhanced_prompt` |
| `POST` | `/api/v1/generate` | Bearer JWT | `prompt`, `tone`, `language`, `length`, optional `context`, `recipient`, `draft_id` | `alternatives` (2 `{subject, body}` items), `model_used`, `history_id`, `draft_id` |
| `POST` | `/api/v1/generate/template` | Bearer JWT | `template_name`, `template_purpose`, `template_subject`, `template_body`, `user_context`, `tone`, `language`, `length`, optional `draft_id` | `subject`, `body`, `template_name`, `model_used`, `history_id`, `draft_id` |
| `POST` | `/api/v1/generate/select` | Bearer JWT | `history_id`, `subject`, `body` | `history_id`, `subject`, `body` |
| `POST` | `/api/v1/generate/regenerate` | Bearer JWT | `history_id`, `original_prompt`, `selected_subject`, `selected_body`, `modification_instructions`, `tone`, `language`, `length` | `subject`, `body`, `model_used`, `history_id` |
| `POST` | `/api/v1/summarize` | Bearer JWT | `email_text`, `language`, `detail` (`Brief`\|`Detailed`), optional `draft_id` | `summary`, `key_points`, `action_items`, `model_used`, `history_id`, `draft_id` |
| `POST` | `/api/v1/improve` | Bearer JWT | `email_text`, optional `draft_id` | `improved_text`, `changes_summary`, `model_used`, `history_id`, `draft_id` |

### Drafts & History
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/drafts` | Bearer JWT | Create draft (`body`, optional `title`, `subject`, `recipient`, `tone`, `category`, `status`) -> `201`. |
| `GET` | `/api/v1/drafts` | Bearer JWT | List paginated drafts (`skip`, `limit`). |
| `GET` | `/api/v1/drafts/{draft_id}` | Bearer JWT | Get single draft owned by user. |
| `PATCH` | `/api/v1/drafts/{draft_id}` | Bearer JWT | Partially update draft owned by user. |
| `DELETE` | `/api/v1/drafts/{draft_id}` | Bearer JWT | Delete draft owned by user -> `204`. |
| `GET` | `/api/v1/history` | Bearer JWT | List paginated history (`history_id`, `draft_id`, `skip`, `limit`). |
| `DELETE` | `/api/v1/history/{history_id}` | Bearer JWT | Delete history entry owned by user -> `204`. |

---

## 12. Database Design

Defined in `backend/app/db/models/` using SQLAlchemy 2.0 ORM.

### Tables & Columns
1. **`users`** (`user.py`)
   - `id` (Integer PK, autoincrement)
   - `email` (String(255), unique, not null, indexed)
   - `full_name` (String(255), nullable)
   - `hashed_password` (String(255), not null)
   - `is_active` (Boolean, not null, default `True`)
   - `created_at`, `updated_at` (`UTCDateTime`, not null)
2. **`email_drafts`** (`email_draft.py`)
   - `id` (Integer PK, autoincrement)
   - `user_id` (Integer FK -> `users.id` `ON DELETE CASCADE`, not null, indexed)
   - `title` (String(255), nullable), `subject` (String(500), nullable), `body` (Text, not null)
   - `recipient` (String(255), nullable), `tone` (String(50), nullable), `category` (String(50), nullable)
   - `status` (String(30), not null, default `'draft'`)
   - `created_at`, `updated_at` (`UTCDateTime`, not null)
3. **`email_history`** (`email_history.py`)
   - `id` (Integer PK, autoincrement)
   - `user_id` (Integer FK -> `users.id` `ON DELETE CASCADE`, not null, indexed)
   - `draft_id` (Integer FK -> `email_drafts.id` `ON DELETE SET NULL`, nullable, indexed)
   - `operation` (String(50), not null)
   - `input_text` (Text, not null), `output_text` (Text, not null)
   - `model_used` (String(100), not null), `metadata_json` (Text, nullable)
   - `created_at` (`UTCDateTime`, not null)

### Data Isolation & Dual-Database Support
- Every repository method (`get_by_id_for_user`, `list_all_for_user`, `delete_for_user`) filters strictly by `user_id`.
- **SQLite (Local):** Enables `PRAGMA foreign_keys=ON` per connection and includes `_migrate_legacy_sqlite_tables` in `session.py` to safely migrate pre-auth SQLite schemas.
- **PostgreSQL (Production):** `normalize_database_url` converts legacy `postgres://` URLs (e.g. from Render) to `postgresql://` for SQLAlchemy + `psycopg2-binary`.

---

## 13. AI Integration

- **Provider & Model:** Groq Cloud via `GroqClient` (`backend/app/ai/client.py`), configured to `llama-3.3-70b-versatile` (`GROQ_TEMPERATURE=0.3`, `GROQ_MAX_TOKENS=1024`, `GROQ_TIMEOUT_SECONDS=30.0`, `GROQ_MAX_RETRIES=2`).
- **JSON Mode & Fallback:** Requests use `response_format={"type": "json_object"}`. If Groq returns HTTP 400 in `json_mode`, `GroqClient` retries once without `response_format` and raises `max_tokens` to at least `2048`.
- **Prompt Engineering (`prompts.py`):**
  - Enforces strict JSON schemas per operation, factual preservation (never inventing dates/names/credentials), salutation rules by tone, and explicit output-language instructions.
  - Wraps all user inputs in `<user_request>` / `<untrusted_email>` tags with `_SECURITY_INSTRUCTION` to ignore embedded instructions.
- **Response Parsing & Two-Alternative Validation (`parser.py`, `email_ai_service.py`):**
  - `parse_json_response` strips markdown code fences/surrounding prose and uses `json.JSONDecoder(strict=False).raw_decode` to extract the JSON object.
  - `generate_email` uses `_extract_two_alternatives` to require **2 distinct, non-empty** `{subject, body}` items (supporting `alternatives`/`options`/`emails` and pair keys). If parsing or 2-alternative extraction fails, `generate_email` performs **one controlled retry**; rate-limit, timeout, and auth errors from Groq propagate immediately without retrying.

---

## 14. Authentication and Security

- **Password Hashing:** Argon2id via `argon2-cffi` (`PasswordHasher()`).
- **JWT Tokens:** HS256 tokens signed with `JWT_SECRET_KEY` (`sub`, `iat`, `exp` claims; default 60-minute expiry). In `APP_ENV=production`, startup/token calls fail fast if `JWT_SECRET_KEY` is missing.
- **Authorization & Isolation:** `get_current_user` validates the bearer token and active user status; all draft/history/AI endpoints scope queries to `current_user.id`.
- **Input & Transport Hardening:** `sanitize_user_input` (strips null bytes/control chars, enforces max lengths), `detect_prompt_injection`, `RequestSizeLimitMiddleware` (1 MB default), and `CORSMiddleware` configured from `CORS_ORIGINS`.

---

## 15. Frontend–Backend Communication

- `frontend/src/api/client.js` creates an Axios instance with `baseURL` from `VITE_API_BASE_URL` and a `35,000 ms` timeout (exceeding the backend's `30s` Groq timeout).
- Request interceptor attaches `Authorization: Bearer <token>` from `localStorage`.
- Response interceptor unwraps `{ error_code, message, details }` into a normalized `Error` object and emits `mailmate:unauthorized` on `401` so `AuthContext` clears the session and redirects to `/login`.

---

## 16. Error Handling and Validation

- **Frontend Validation:** Blank/oversized inputs are caught before API calls in `useEmailWorkspace.js`, `LoginPage.jsx`, `RegisterPage.jsx`, `TemplatesPage.jsx`, and `DraftModal.jsx`. Stale `apiError` state clears automatically when editing inputs or expanding collapsed input.
- **Backend Validation & Exception Mapping (`exceptions.py`):**
  - Pydantic `RequestValidationError` -> `422 VALIDATION_ERROR` with field-level `details`.
  - `UnauthorizedError` -> `401`, `NotFoundError` -> `404`, `ConflictError` -> `409`, `ExternalServiceError` (Groq failures/timeouts/rate limits) -> `502`, unexpected errors -> `500` (never leaking stack traces).

---

## 17. Testing Strategy and Actual Test Results

All tests were executed against the current codebase with mocked Groq responses for deterministic AI testing:
- **Backend (`cd backend && .\.venv\Scripts\python.exe -m pytest -q`):** **106 passed, 0 failed** across 14 test modules (`tests/api/` and `tests/unit/`), covering auth, drafts, history, health, AI guardrails/parser/prompts, multilingual output, salutation rules, templates, two-alternative validation/retry, and concurrent multi-account generation.
- **Frontend Linting (`cd frontend && npm run lint`):** `eslint .` passed with **0 errors**.
- **Frontend Production Build (`cd frontend && npm run build`):** `vite build` succeeded (`dist/` generated cleanly).
- **Frontend Utility Tests (`cd frontend && node --test src/utils/*.test.js`):** **33 passed, 0 failed** across 7 test suites (`historyFilters`, `operationTheme`, `promptEnhancement`, `summaryDraft`, `templatePrompt`, `textStats`, `voiceInput`, `workspaceLayout`).

---

## 18. Local Setup and Execution Instructions

### Backend
```bash
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1   # or: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Set GROQ_API_KEY and JWT_SECRET_KEY in backend/.env
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
# Confirm VITE_API_BASE_URL=http://127.0.0.1:8000
npm run dev
```

---

## 19. Environment Variables

### Backend (`backend/.env.example`)
| Variable | Default / Example | Description |
| --- | --- | --- |
| `APP_NAME` | `Mailmate-AI` | Application title |
| `APP_VERSION` | `0.1.0` | API version |
| `APP_ENV` | `development` | `development`, `testing`, or `production` |
| `DEBUG` | `true` (`.env.example`) / `false` (`config.py`) | Debug mode |
| `LOG_LEVEL` | `INFO` | Logging level |
| `API_V1_PREFIX` | `/api/v1` | API route prefix |
| `CORS_ORIGINS` | `["http://localhost:5173","http://127.0.0.1:5173"]` | Allowed frontend origins |
| `MAX_REQUEST_SIZE_BYTES` | `1048576` | Max request body size (1 MB) |
| `DATABASE_URL` | `sqlite:///./mailmate.db` | SQLite or PostgreSQL connection URL |
| `GROQ_API_KEY` | *(required secret)* | Groq Cloud API key |
| `GROQ_MODEL` | `llama-3.3-70b-versatile` | Groq model ID |
| `GROQ_TIMEOUT_SECONDS` | `30.0` | Groq request timeout |
| `GROQ_MAX_RETRIES` | `2` | Groq SDK transport retries |
| `GROQ_TEMPERATURE` | `0.3` | Sampling temperature |
| `GROQ_MAX_TOKENS` | `1024` | Max completion tokens |
| `JWT_SECRET_KEY` | *(required in production)* | HS256 signing secret |
| `JWT_ALGORITHM` | `HS256` | JWT signing algorithm |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Token lifetime in minutes |

### Frontend (`frontend/.env.example`)
| Variable | Default / Example | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000` | Backend API base URL |

---

## 20. Deployment Architecture and Instructions

### Frontend on Vercel (`frontend/vercel.json`)
- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`
- SPA Rewrite: all routes `/(.*)` rewrite to `/index.html`.
- Set `VITE_API_BASE_URL` in Vercel project environment variables to the deployed Render backend URL.

### Backend & PostgreSQL on Render (`render.yaml`)
- `render.yaml` defines:
  - **PostgreSQL (`mailmate-ai-db`):** Database `mailmate`, user `mailmate`, injected into `DATABASE_URL`.
  - **Web Service (`mailmate-ai-backend`):** `runtime: python`, `rootDir: backend`, `buildCommand: pip install -r requirements.txt`, `healthCheckPath: /api/v1/health`.
  - **Start Command:** `render.yaml` currently specifies `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. If running with **Gunicorn + ASGI workers** (`gunicorn app.main:app -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:$PORT`), add `gunicorn` to `backend/requirements.txt` first.
- Set `GROQ_API_KEY` and `CORS_ORIGINS` (your Vercel URL) in Render; `JWT_SECRET_KEY` is auto-generated via `generateValue: true`.

---

## 21. Data Storage and Privacy

- All user drafts and AI operation history are stored in `email_drafts` and `email_history` tied via foreign keys to `users.id`.
- Deleting a user cascades to delete all owned drafts and history entries.
- No Groq API keys, database credentials, or JWT secrets are ever exposed to the frontend bundle.
- `Enhance Prompt` does not persist history or drafts; only completed `generate`, `generate/template`, `summarize`, and `improve` operations log to `email_history`.

---

## 22. Known Limitations and Future Enhancements

### Current Limitations
- No built-in SMTP/Gmail/Outlook sending (users copy or save drafts).
- Voice input relies on browser `SpeechRecognition` / `webkitSpeechRecognition` (not supported in all browsers).
- No email verification or password-reset email flow yet (`LoginPage` displays an informational notice for "Forgot password?").
- No Alembic migration scripts; schema changes rely on SQLAlchemy `create_all` and `_migrate_legacy_sqlite_tables`.

### Planned / Future Enhancements
- Direct email provider integration (Gmail/Outlook OAuth & send).
- Password reset and email verification flows.
- Alembic database migrations for production PostgreSQL schema evolution.
- Configurable custom user templates and tone presets.

---

## 23. Project Directory Structure

```text
Mailmate-AI/
├── backend/
│   ├── app/
│   │   ├── ai/                 # client.py, guardrails.py, languages.py, parser.py, prompts.py
│   │   ├── api/                # deps.py, routes/{auth,drafts,email_ai,health}.py
│   │   ├── core/               # auth.py, config.py, exceptions.py, logging.py, security.py
│   │   ├── db/                 # base.py, session.py, models/{user,email_draft,email_history}.py
│   │   ├── repositories/       # user_repository.py, draft_repository.py, history_repository.py
│   │   ├── schemas/            # auth.py, common.py, draft.py, email_ai.py
│   │   ├── services/           # auth_service.py, draft_service.py, email_ai_service.py
│   │   └── main.py
│   ├── tests/
│   │   ├── api/                # test_auth.py, test_drafts.py, test_email_ai.py, test_health.py
│   │   ├── unit/               # 10 unit test modules
│   │   └── conftest.py
│   ├── .env.example
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/                # client.js, authApi.js, emailApi.js
│   │   ├── assests/images/     # logo (2).png
│   │   ├── assets/images/      # mailmate-auth.png
│   │   ├── components/         # auth/, common/, drafts/, history/, workspace/, CopyButton.jsx
│   │   ├── context/            # AuthContext.jsx
│   │   ├── data/               # emailTemplates.js
│   │   ├── hooks/              # useDrafts.js, useEmailWorkspace.js, useHistory.js, useVoiceRecognition.js
│   │   ├── layouts/            # AppLayout.jsx
│   │   ├── pages/              # Workspace, Templates, Drafts, History, Login, Register, NotFound
│   │   ├── routes/             # AppRoutes.jsx
│   │   ├── utils/              # 11 utility modules + 7 *.test.js suites
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── project_documentation.md
├── README.md
└── render.yaml
```

---

## 24. Conclusion

Mailmate-AI delivers a secure, modular, and user-isolated AI email workspace combining Groq Cloud's `llama-3.3-70b-versatile` model with structured JSON validation, distinct mode-specific UX, multilingual support, and production-ready Vercel/Render deployment configurations.
