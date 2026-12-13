# InterviewSim

AI interview-simulation app. Milestone 1 (foundation): React + TypeScript frontend, FastAPI backend, and a `/health` check connecting them.

## Prerequisites

- Node.js 20+ and npm
- Python 3.12+ (tested on 3.14)

## Environment

Copy the example env file and fill in values:

```bash
cp .env.example .env
```

| Key | Purpose |
|---|---|
| `APP_NAME` | Backend app title |
| `FRONTEND_ORIGIN` | Allowed CORS origin (default `http://localhost:5173`) |
| `DATABASE_URL` | SQLite by default (`backend/interviewsim.db`, resolved from the backend directory); set a Postgres URL to deploy |
| `LLM_BASE_URL` | OpenAI-compatible endpoint (default `https://openrouter.ai/api/v1`) |
| `LLM_MODEL` | Model ID used for evaluation; evaluation returns 503 while this or the key is empty |
| `LLM_API_KEY` | Server-side LLM key; never expose to the frontend |

Optional frontend override: `VITE_API_URL` (defaults to `http://localhost:8000`).

## Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Runs at `http://localhost:8000`. Check it:

```bash
curl http://localhost:8000/health
# {"status":"ok"}
```

Interactive API docs: `http://localhost:8000/docs`.

### Interview loop (client contract)

1. `POST /api/interviews/{id}/responses` stores the answer and returns only `{"response_id": N}` (no `next_question` field).
2. `POST /api/responses/{response_id}/evaluate` stores the evaluation. Returns 503 until `LLM_API_KEY` and `LLM_MODEL` are set.
3. `GET /api/interviews/{id}/current-question` returns the next question and applies follow-up and adaptive rules.

Evaluate before asking for the next question. If the client advances first, the answer has no evaluation, so no follow-up is offered and the bank moves on.

`GET /api/interviews/{id}/report` returns the aggregated report in any session status (`created`, `in_progress`, `completed`); it returns 404 only for an unknown session.

## Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`; the page shows `Backend: ok` when the backend is reachable, `Backend: unreachable` if it is not.

Build for production:

```bash
npm run build
```
