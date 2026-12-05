# ✉️ MailMate AI

**Your AI-powered assistant for smarter email communication.**

MailMate AI is a Generative AI-powered platform that helps users compose, rewrite, summarize, and improve professional emails based on their instructions, communication objectives, context, and preferred tone.

Whether you're writing an academic request, a professional email, or a personal message, MailMate AI helps make communication clearer, more effective, and effortless.

## 🎯 Problem Statement

Writing effective emails can be time-consuming. Users often struggle with choosing the right words, maintaining an appropriate tone, structuring messages, and correcting grammatical mistakes.

MailMate AI addresses these challenges by providing an AI-powered workspace that simplifies email composition and enhancement.

## ✨ Key Features

- **AI Email Generation:** Generate context-aware emails from user instructions.
- **Email Rewriting:** Rewrite existing emails to improve their wording and structure.
- **Email Summarization:** Convert lengthy emails into concise summaries.
- **Grammar & Clarity Improvement:** Enhance grammar, readability, and communication effectiveness.
- **Tone Customization:** Adapt emails to different communication styles.
- **Multiple Communication Contexts:** Support academic, professional, and personal communication.
- **Copy & Edit:** Review, modify, and copy generated email content.

## 🛠️ Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML5, CSS |
| Styling | Tailwind CSS |
| Build Tool | Vite |
| Backend | Python, FastAPI |
| Generative AI | Groq Cloud API, LLM |
| Database | SQLite3 |
| Development Environment | Google Antigravity |
| Version Control | Git, GitHub |
| Frontend Deployment | Vercel |

*FAISS, ChromaDB, and Hugging Face embeddings are optional and will only be introduced if Retrieval-Augmented Generation (RAG) is implemented.*

## 🏗️ Project Architecture

```text
User
  |
  v
React + Tailwind CSS
  |
  v
Python + FastAPI
  |
  v
Prompt Engineering
  |
  v
Groq Cloud API (LLM)
  |
  v
Generated / Enhanced Email
  |
  v
React Output Interface
```

SQLite3 can be used to store draft history and other application data.

## 📁 Project Structure

```text
MailMate-AI/
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── main.py
│   ├── ai_service.py
│   ├── database.py
│   ├── requirements.txt
│   └── .env.example
│
├── docs/
│   └── API_CONTRACT.md
│
├── .gitignore
└── README.md
```

*The structure may evolve as development progresses.*

## ⚙️ Getting Started

### Prerequisites

- Node.js and npm
- Python 3.10+
- Git
- Groq API key

### 1. Clone the repository

```bash
git clone https://github.com/YOUR-USERNAME/MailMate-AI.git
cd MailMate-AI
```

### 2. Set up the frontend

```bash
cd frontend
npm install
npm run dev
```

### 3. Set up the backend

Open another terminal:

```bash
cd backend
python -m venv venv
```

Activate the environment:

**Windows:**
```bash
venv\Scripts\activate
```

**Linux / macOS:**
```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file using `.env.example` and add your Groq API key:

```env
GROQ_API_KEY=your_groq_api_key
```

Start the backend:

```bash
uvicorn main:app --reload
```

Backend API documentation will be available at:

`http://127.0.0.1:8000/docs`

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/generate` | Generate an email |
| POST | `/api/rewrite` | Rewrite an existing email |
| POST | `/api/summarize` | Summarize an email |
| POST | `/api/improve` | Improve grammar, clarity, and tone |



## 🔐 Security

- API keys are stored in backend environment variables.
- Secret credentials must never be committed to GitHub.
- `.env` files are excluded through `.gitignore`.

## 🚀 Future Enhancements

- Gmail and Outlook integration.
- Reply suggestions based on email conversations.
- AI-powered action-item and deadline extraction.
- Multilingual email generation.
- Retrieval-Augmented Generation (RAG), if needed.


*MailMate AI — Write better. Communicate smarter.*
=======succeed, full Draft CRUD (`POST`/`GET`/`PATCH`/`DELETE`) persists to SQLite, `/api/v1/history` returns consistent paginated responses, and `/api/v1/generate` without `GROQ_API_KEY` returns a safe `502` (`EXTERNAL_SERVICE_ERROR`) without creating misleading history records.
- **Limitations:**
  - Live Groq Cloud inference requires creating `backend/.env` with a valid `GROQ_API_KEY` (not stored in the repository).
  - Automated Chrome DevTools UI clicking requires Chrome remote debugging to be enabled locally; UI behavior was verified via Vite production build, ESLint, and live HTTP integration probes.

## Deployment Preparation (GitHub, Render & Vercel)

### 1. GitHub Setup
1. Verify no `.env` files or secrets are present before initializing Git.
2. Initialize and push to GitHub:
   ```powershell
   git init
   git add .
   git status
   git commit -m "Initial Mailmate-AI full-stack application"
   git branch -M main
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```

### 2. Backend Deployment on Render (`render.yaml`)
- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/api/v1/health`
- **Database Persistence:** Render's free web service filesystem is ephemeral, so SQLite data resets on redeploy/restart. Use **Render Managed PostgreSQL** (`DATABASE_URL` automatically injected via `render.yaml`, with `psycopg2-binary` and `postgres://` → `postgresql://` normalization built in). SQLite (`sqlite:///./mailmate.db`) remains the default for local development.
- **Required Render Environment Variables:**
  - `GROQ_API_KEY` — Your Groq Cloud API key (backend-only secret)
  - `CORS_ORIGINS` — Your deployed Vercel URL (e.g. `https://your-app.vercel.app`)
  - `DATABASE_URL` — PostgreSQL connection string from Render Postgres
  - `APP_ENV=production`, `DEBUG=false`

### 3. Frontend Deployment on Vercel (`frontend/vercel.json`)
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** `frontend/vercel.json` rewrites all routes (`/(.*)`) to `/index.html` so refreshing `/drafts` or `/history` works.
- **Required Vercel Environment Variable:**
  - `VITE_API_BASE_URL` — Your deployed Render backend URL (e.g. `https://mailmate-ai-backend.onrender.com`, no trailing slash)
- **Verification:** After deploying both services, open `<render-url>/api/v1/health` to confirm `{"status": "healthy"}`, then open `<vercel-url>` and verify the header badge shows **API Connected**.
>>>>>>> 5ebb296 (Initial commit)
