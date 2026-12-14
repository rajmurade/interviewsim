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
`VITE_AVATAR_URL` overrides the avatar model path (defaults to `/avatars/interviewer.vrm`).

## Avatar asset

The live interview loads one VRM model from `frontend/public/avatars/interviewer.vrm`.
The file in this repo is *VRM1_Constraint_Twist_Sample* © 2022 pixiv Inc., used under
the [VRM Public License 1.0](https://vrm.dev/licenses/1.0/) (redistribution and
modification allowed, credit not required; we credit it here). VRM files are
typically 5–30 MB; this one is ~10 MB, and it is served as a static file, not
bundled into the JS.

If the file is missing, the interviewer panel shows a placeholder card and the
interview continues normally. Replace it with any VRM 0.x or 1.0 avatar you hold
a licence for — the renderer adapts to the model's own head bone.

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

### Checking evaluation consistency

Repeated evaluations of the same answer should land on similar scores. With a
configured key, from `backend/`:

```bash
python scripts/check_consistency.py --session-id 12 --repeats 3
```

It evaluates every stored answer in the session `--repeats` times directly
against the model, prints min/max/spread per dimension, and flags any spread
above 2. It exits 1 when something is flagged, 0 when stable, and 2 when the
session, the answers or the LLM configuration is missing. Nothing is written to
the database. Each repeat is a separate **billable** model call, so a higher
`--repeats` multiplies the cost.

## Security notes

- `.env` is gitignored. Secrets such as `LLM_API_KEY` stay backend-only and never reach the browser.
- Set `AUTH_SECRET` to a random value of at least 32 bytes before any deploy; the built-in default is for development only.
- A public deploy must set `ALLOW_ANONYMOUS=False`, because anonymous sessions have no owner and anyone who guesses a session id can read them.
- Sign-in tokens live in `localStorage` for this project's scope; revisit that before a high-security deployment.

## Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Home → Setup → live interview (text or voice, always
text for now) → report. The interviewer speaks each question through the browser's
speech synthesis unless muted, and the interview works with or without the avatar
model and with or without an LLM key.

Build for production:

```bash
npm run build
```
