# InterviewSim

InterviewSim is a text-first practice-interview app: pick a role, level and difficulty, answer adaptive questions, and get a rubric-based report per topic. FastAPI and SQLAlchemy serve a React + TypeScript frontend. **Practice feedback, not a hiring decision.**

The full milestone brief is in [InterviewSim_Project_Blueprint.md](InterviewSim_Project_Blueprint.md).

## Prerequisites

- Node.js 20+ and npm
- Python 3.11+ (tested on 3.13 and 3.14)
- No Docker required.

## Quick start

Backend (terminal 1):

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Frontend (terminal 2):

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:8000` (interactive docs at `/docs`).
The SQLite file is `backend/interviewsim.db`; the question bank seeds itself on first start.

## Environment variables

Copy `.env.example` to `.env` at the repo root (gitignored), then fill in values.
`VITE_*` variables belong to the frontend; the rest are backend-only.

| Variable | Default | Required for deploy | Purpose |
|---|---|---|---|
| `APP_NAME` | `InterviewSim` | no | FastAPI title |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | yes | Exact CORS origin allowed; no wildcard |
| `DATABASE_URL` | `sqlite:///backend/interviewsim.db` | yes | Database; `postgres://` and `postgresql://` are normalised to `postgresql+psycopg://` |
| `LLM_BASE_URL` | `https://openrouter.ai/api/v1` | no | OpenAI-compatible endpoint |
| `LLM_MODEL` | empty | for evaluation | Model ID; evaluation returns 503 while empty |
| `LLM_API_KEY` | empty | for evaluation | Server-side key, never sent to the browser |
| `AUTH_SECRET` | dev-only value | yes | JWT signing secret; use 32+ random bytes when `ALLOW_ANONYMOUS=False`. Startup refuses the default secret in that case |
| `AUTH_TOKEN_TTL_HOURS` | `168` | no | Token lifetime in hours |
| `ALLOW_ANONYMOUS` | `true` | yes | Ownerless sessions are allowed; a public deploy must set `false` |
| `VITE_API_URL` | `http://localhost:8000` | yes, at build | API base URL baked into the frontend build |
| `VITE_AVATAR_URL` | `/avatars/interviewer.vrm` | no | Avatar model path |

## Tests and gates

```bash
cd backend && pytest -q
cd frontend && npm run test
cd frontend && npx tsc -b
cd frontend && npm run lint
cd frontend && npm run build   # includes tsc -b
```

Evaluation consistency (needs a configured key; writes nothing to the database):

```bash
cd backend
python scripts/check_consistency.py --session-id 12 --repeats 3
```

It re-evaluates each stored answer directly against the model and prints min/max/spread per
dimension, flagging spread above 2. It exits 2 with a clear message when the LLM is not
configured, 1 when something is flagged, 0 when stable. **Each repeat is a billable call.**

## Architecture

```text
backend/
  app/api/        auth, interviews, questions, responses, evaluations, reports, performance
  app/engine/     question selection, evaluation, adaptive rules, consistency spread
  app/services/   LLM client, report and performance aggregation
  app/database/   SQLAlchemy models and session
  app/core/       settings, security helpers
  tests/          pytest suite
  scripts/        check_consistency.py
frontend/
  src/pages/      Home, Setup, LiveInterview, InterviewReport, History, Login
  src/services/   API client, speech synthesis and speech input
  src/stores/     auth and interview state
  src/components/ UI primitives, avatar, offline banner
```

Client loop contract:

1. `POST /api/interviews/{id}/responses` stores the answer and returns `{"response_id": N}`.
2. `POST /api/responses/{response_id}/evaluate` stores the evaluation.
3. `GET /api/interviews/{id}/current-question` returns the next question and applies follow-up/adaptive rules.

Evaluate before asking for the next question. If the client advances first, that answer has
no evaluation, so no follow-up is offered and the bank moves on.

## API endpoints

| Method and path | Access |
|---|---|
| `GET /health` | public |
| `POST /api/auth/register` | public |
| `POST /api/auth/login` | public |
| `GET /api/users/me` | owner only |
| `GET /api/users/me/performance` | owner only |
| `POST /api/interviews` | owner-or-anonymous |
| `GET /api/interviews` | owner-or-anonymous |
| `GET /api/interviews/{id}` | owner-or-anonymous |
| `POST /api/interviews/{id}/start` | owner-or-anonymous |
| `POST /api/interviews/{id}/end` | owner-or-anonymous |
| `GET /api/interviews/{id}/current-question` | owner-or-anonymous |
| `POST /api/interviews/{id}/responses` | owner-or-anonymous |
| `GET /api/interviews/{id}/responses` | owner-or-anonymous |
| `GET /api/interviews/{id}/report` | owner-or-anonymous |
| `POST /api/responses/{response_id}/evaluate` | owner-or-anonymous |
| `GET /api/responses/{response_id}/evaluation` | owner-or-anonymous |
| `GET /api/performance` | owner-or-anonymous |

"Owner-or-anonymous": signed-in callers see only their own sessions; with anonymous mode
enabled, ownerless sessions are visible to anyone who knows the id. With
`ALLOW_ANONYMOUS=False`, those routes require a token.

## Deployment (Render + Neon/Supabase + Vercel)

The same code runs locally and in production; only configuration differs. No Docker, no
separate production branch. If you prefer another host, keep the same three artifacts:
Postgres, a Python API and a static frontend.

1. **Postgres.** Create a Neon or Supabase project and copy its connection string. Rewrite
   the scheme to `postgresql+psycopg://` (keep any `sslmode=require`). Set it as
   `DATABASE_URL`; tables and the evaluations unique index are created on startup.
2. **API.** On Render, create a Blueprint from this repo. `render.yaml` builds `backend/`
   with `pip install -r requirements.txt` and starts
   `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Fill `DATABASE_URL`, `LLM_MODEL`,
   `LLM_API_KEY` and set `FRONTEND_ORIGIN` (a placeholder is fine for now). Render
   generates `AUTH_SECRET`; `ALLOW_ANONYMOUS` is already `false`.
3. **Frontend.** On Vercel, import the repo, set the root directory to `frontend`, build
   with `npm run build`, output `dist`, and set `VITE_API_URL` to the Render URL.
   `frontend/vercel.json` serves real files first and rewrites `/history`, `/report/12`
   and other app routes to `index.html`. Vite bakes `VITE_API_URL` at build time, so
   changing it needs a fresh build/redeploy.
4. **Close the loop.** Set `FRONTEND_ORIGIN` on Render to the Vercel URL and redeploy the
   API; CORS reads it at startup.

First-run check: `curl https://<api>/health` returns `{"status":"ok","llm_configured":...}`,
then register, sign in, create one session and open its report.

## Manual QA checklist

- [ ] Mic allow: spoken text lands in the textarea and can be edited.
- [ ] Mic deny: mapped error shown; typing still works.
- [ ] Unsupported browser: speech input falls back to typing.
- [ ] Voice transcript edit + submit reaches the next question.
- [ ] No LLM key: offline banner shows, answers still save, evaluation-unavailable note appears.
- [ ] Missing avatar file: placeholder card, interview continues.
- [ ] Stale submit after another tab advanced: current question reloads, typed text kept.
- [ ] Report load failure: error copy + Retry recovers.
- [ ] 375px header: History, Start and Sign in/Log out still fit.
- [ ] Signed out with `ALLOW_ANONYMOUS=False`: Home, Setup, Live and Report show sign-in prompts.

## Limitations

- SQLite is the local default; deployed instances need Postgres.
- No Alembic: tables are created and the evaluations unique index is added at startup.
- No rate limiting, no password reset, no email verification.
- Single worker; no background queue or cross-process coordination.
- Auth tokens live in `localStorage`.
- Anonymous mode must be off in production; `ALLOW_ANONYMOUS=False` also requires a non-default `AUTH_SECRET`.
- Evaluation needs `LLM_MODEL` and `LLM_API_KEY`; otherwise answers save but scores stay empty.

## Avatar licence and credits

The live interview loads one VRM model from `frontend/public/avatars/interviewer.vrm`.
The file in this repo is *VRM1_Constraint_Twist_Sample* © 2022 pixiv Inc., used under
the [VRM Public License 1.0](https://vrm.dev/licenses/1.0/) (redistribution and
modification allowed, credit not required; we credit it here). VRM files are
typically 5–30 MB; this one is ~10 MB, and it is served as a static file, not
bundled into the JS.

If the file is missing, the interviewer panel shows a placeholder card and the
interview continues normally. Replace it with any VRM 0.x or 1.0 avatar you hold
a licence for; the renderer adapts to the model's own head bone.
