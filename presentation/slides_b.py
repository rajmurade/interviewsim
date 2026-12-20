"""Slides 7-13: technical approach (stack, architecture, loop, data, safety, timeline, prototype)."""
from pptx.enum.dml import MSO_LINE_DASH_STYLE
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN

from deck_kit import (
    AMBER_B, AMBER_D, AMBER_L, BODY, EMER, EMER_B, EMER_L, FAINT, INDIGO, INDIGO_D,
    INDIGO_L, INDIGO_LL, INDIGO_T, INK, LINE, MONO, MUTED, SUBTLE, WHITE,
    arrow, box, browser, double_arrow, header, line, new_slide, notes, P, shape_text, tag,
    txt,
)


def s07_stack(prs):
    s = new_slide(prs, "technical")
    header(s, 7, "03 · TECHNICAL APPROACH", "Stack: boring where it can be, smart where it matters",
           "A small, typed surface: React in the browser, FastAPI in the middle, one "
           "OpenAI-compatible model behind it.")
    cols = [
        ("FRONTEND", "React 19 SPA", [
            "TypeScript + Vite build",
            "Tailwind CSS v4 design tokens",
            "Zustand stores · React Router 7",
            "Web Speech API: recognition + synthesis",
            "Hand-built SVG charts (no chart library)",
        ]),
        ("BACKEND", "FastAPI on Python 3.13", [
            "Pydantic v2 request / response schemas",
            "SQLAlchemy 2 ORM + sessions",
            "PyJWT (HS256) accounts",
            "17 REST routes including /health",
            "psycopg driver · SQLite dev / Postgres prod",
        ]),
        ("AI LAYER", "OpenAI-compatible client", [
            "Google Gemini via LLM_BASE_URL / LLM_MODEL",
            "Strict JSON output + one repair retry",
            "Answer wrapped as untrusted data",
            "Prompt: role, level, interview type, topics, last 3 turns",
            "Reply / follow-up / topic validated in code",
        ]),
        ("DATA & DELIVERY", "SQLite → Postgres", [
            "Render Blueprint: render.yaml (free plan)",
            "Vercel static build + SPA rewrites",
            "Hosted Postgres via DATABASE_URL",
            "Secrets only in server env; examples tracked",
            "No Docker · no Alembic (create_all on startup)",
        ]),
    ]
    for i, (label, heading, items) in enumerate(cols):
        x = 0.55 + i * 3.1
        y, w, h = 1.94, 2.93, 3.85
        box(s, x, y, w, h, fill=WHITE, line=LINE)
        tf = txt(s, x + 0.2, y + 0.2, w - 0.4, 0.2)
        P(tf, label, size=8.2, bold=True, color=INDIGO)
        tf = txt(s, x + 0.2, y + 0.44, w - 0.4, 0.32)
        P(tf, heading, size=14.2, bold=True, color=INK)
        line(s, x + 0.2, y + 0.86, x + w - 0.2, y + 0.86, color=LINE, width=0.75)
        tf = txt(s, x + 0.2, y + 1.0, w - 0.36, h - 1.1)
        for j, item in enumerate(items):
            P(tf, [("—  ", {"color": INDIGO, "bold": True}), (item, {"color": BODY})],
              size=9.8, sa=6, ls=1.08)
    band = box(s, 0.55, 6.08, 12.23, 0.56, fill=SUBTLE, line=LINE)
    shape_text(band, [("Small surface, on purpose   ", {"bold": True, "color": INK, "size": 9.3}),
                      ("one Pydantic contract · SVG charts by hand · no Docker · no Alembic · "
                       "the model provider is an env switch, not a rewrite", {"color": MUTED, "size": 9.2})],
               align=PP_ALIGN.LEFT, pad=0.22)
    notes(s, "Four layers. The frontend is a React 19 SPA in TypeScript with Tailwind v4, Zustand, "
             "React Router and the browser's Web Speech API; charts are hand-built SVG. The backend "
             "is FastAPI on Python 3.13 with Pydantic v2 and SQLAlchemy 2, exposing 17 REST routes. "
             "The AI layer uses any OpenAI-compatible endpoint; we run Gemini through its "
             "OpenAI-compatible URL. Storage is SQLite locally and PostgreSQL in production, "
             "with Render and Vercel configs already in the repo.")


def s08_arch(prs):
    s = new_slide(prs, "arch")
    header(s, 8, "03 · TECHNICAL APPROACH", "How the system fits together",
           "One REST contract between a typed single-page app and a layered FastAPI backend.")
    # ---- left card
    lx, ly, lw, lh = 0.55, 1.94, 2.95, 4.42
    box(s, lx, ly, lw, lh, fill=WHITE, line=LINE)
    tf = txt(s, lx + 0.16, ly + 0.15, lw - 0.3, 0.22)
    P(tf, "BROWSER · REACT SPA", size=8.4, bold=True, color=INDIGO)
    tf = txt(s, lx + 0.16, ly + 0.36, lw - 0.3, 0.2)
    P(tf, "Vite build · static on Vercel", size=7.8, color=MUTED)
    left_boxes = [
        ("Pages (9 routes)",
         "landing · login · dashboard · setup · history · performance · settings · interview · report"),
        ("Services", "api.ts REST wrapper · speech.ts TTS · speechInput.ts STT"),
        ("State", "authStore — JWT token · interviewStore — session, question, pending"),
    ]
    for i, (t, b) in enumerate(left_boxes):
        bx = lx + 0.14
        by = ly + 0.68 + i * 1.2
        box(s, bx, by, lw - 0.28, 1.08, fill=SUBTLE, line=LINE)
        tf = txt(s, bx + 0.12, by + 0.1, lw - 0.5, 0.2)
        P(tf, t, size=9.5, bold=True, color=INK)
        tf = txt(s, bx + 0.12, by + 0.34, lw - 0.5, 0.68)
        P(tf, b, size=8.3, color=MUTED, ls=1.1)
    # ---- middle card
    mx, my, mw, mh = 4.5, 1.94, 4.25, 4.42
    box(s, mx, my, mw, mh, fill=WHITE, line=LINE)
    tf = txt(s, mx + 0.18, my + 0.15, mw - 0.3, 0.22)
    P(tf, "FASTAPI APPLICATION", size=8.4, bold=True, color=INDIGO)
    tf = txt(s, mx + 0.18, my + 0.36, mw - 0.3, 0.2)
    P(tf, "layered: routers → engines → services → database", size=7.8, color=MUTED)
    layers = [
        ("API routers", "auth · interviews · questions · responses · evaluations · reports · performance"),
        ("Engines", "question_engine (bank pick) · adaptive_engine (next question) · "
                    "evaluation_engine (LLM prompt + strict parse)"),
        ("Services", "llm_service (OpenAI-compatible client) · report & performance aggregation"),
        ("Database layer", "SQLAlchemy 2 models + session · Pydantic v2 schemas"),
    ]
    for i, (t, b) in enumerate(layers):
        bx = mx + 0.16
        by = my + 0.68 + i * 0.92
        box(s, bx, by, mw - 0.32, 0.82, fill=SUBTLE, line=LINE)
        tf = txt(s, bx + 0.12, by + 0.08, mw - 0.56, 0.2)
        P(tf, t, size=9.5, bold=True, color=INK)
        tf = txt(s, bx + 0.12, by + 0.3, mw - 0.56, 0.48)
        P(tf, b, size=8.1, color=MUTED, ls=1.05)
    # ---- right column: database + LLM
    rx, rw = 9.75, 3.03
    box(s, rx, 1.94, rw, 1.72, fill=WHITE, line=LINE)
    tf = txt(s, rx + 0.18, 2.08, rw - 0.3, 0.22)
    P(tf, "POSTGRES / SQLITE", size=8.4, bold=True, color=INDIGO)
    tf = txt(s, rx + 0.18, 2.34, rw - 0.3, 0.22)
    P(tf, "Relational store", size=11.5, bold=True, color=INK)
    tf = txt(s, rx + 0.18, 2.64, rw - 0.32, 0.9)
    P(tf, "users · interview_sessions · questions · responses · evaluations · performance_history",
      size=8.5, color=BODY, ls=1.12)
    P(tf, "SQLite for local dev · psycopg for hosted Postgres", size=7.7, color=MUTED, sb=3)
    box(s, rx, 3.9, rw, 2.46, fill=WHITE, line=LINE)
    tf = txt(s, rx + 0.18, 4.04, rw - 0.3, 0.22)
    P(tf, "LLM API", size=8.4, bold=True, color=INDIGO)
    tf = txt(s, rx + 0.18, 4.3, rw - 0.3, 0.55)
    P(tf, "Google Gemini", size=12.5, bold=True, color=INK)
    P(tf, "via an OpenAI-compatible endpoint", size=8, color=MUTED)
    tf = txt(s, rx + 0.18, 4.92, rw - 0.34, 1.3)
    P(tf, "→  strict JSON: six scores, feedback, reply, follow-up, topic", size=8.4, color=BODY, sa=4, ls=1.08)
    P(tf, "→  one repair retry on invalid output", size=8.4, color=BODY, sa=4)
    P(tf, "→  key lives only in server env", size=8.4, color=BODY)
    # ---- arrows between cards
    double_arrow(s, 3.64, 3.84, 0.72, 0.26)
    tf = txt(s, 3.4, 3.42, 1.2, 0.22)
    P(tf, "REST /api", size=8, bold=True, color=INK, align=PP_ALIGN.CENTER)
    tf = txt(s, 3.35, 4.14, 1.3, 0.22)
    P(tf, "JSON · Bearer JWT", size=6.9, color=MUTED, align=PP_ALIGN.CENTER)
    double_arrow(s, 8.89, 2.66, 0.72, 0.26)
    tf = txt(s, 8.66, 2.22, 1.18, 0.22)
    P(tf, "SQLAlchemy", size=8, bold=True, color=INK, align=PP_ALIGN.CENTER)
    tf = txt(s, 8.66, 2.98, 1.18, 0.22)
    P(tf, "ORM · psycopg", size=6.9, color=MUTED, align=PP_ALIGN.CENTER)
    double_arrow(s, 8.89, 4.98, 0.72, 0.26)
    tf = txt(s, 8.6, 4.54, 1.3, 0.22)
    P(tf, "HTTPS · JSON", size=8, bold=True, color=INK, align=PP_ALIGN.CENTER)
    tf = txt(s, 8.55, 5.3, 1.4, 0.22)
    P(tf, "one key, env-switched", size=6.9, color=MUTED, align=PP_ALIGN.CENTER)
    tf = txt(s, 0.55, 6.54, 12.23, 0.3)
    P(tf, [("Auth & CORS   ", {"bold": True, "color": INK, "size": 8.8}),
           ("JWT (HS256) in the Authorization header · CORS pinned to one FRONTEND_ORIGIN · "
            "ALLOW_ANONYMOUS=false in production; the default AUTH_SECRET is refused at startup.",
            {"color": MUTED, "size": 8.8})])
    notes(s, "Read this diagram left to right. The browser SPA holds nine pages, three small "
             "services and two Zustand stores. It talks to FastAPI over REST with JSON and a "
             "Bearer JWT. The backend is layered: routers, engines, services and the database "
             "layer. It persists to PostgreSQL or SQLite through SQLAlchemy and calls the LLM "
             "over HTTPS with strict JSON expectations.")


def s09_loop(prs):
    s = new_slide(prs, "loop")
    header(s, 9, "03 · TECHNICAL APPROACH", "One answer, one full turn — the interview loop",
           "The server keeps only stored rows between turns, so a refresh can always rebuild the screen.")

    def step(x, y, label, body, hi=False):
        box(s, x, y, 3.0, 1.5, fill=INDIGO_L if hi else WHITE, line=INDIGO if hi else LINE,
            lw=1.15 if hi else 0.75)
        tf = txt(s, x + 0.18, y + 0.14, 2.66, 0.24)
        P(tf, label, size=9, bold=True, color=INDIGO)
        tf = txt(s, x + 0.18, y + 0.44, 2.66, 0.95)
        P(tf, body, size=9.5, color=INK if hi else BODY, ls=1.12)

    # preamble
    box(s, 0.55, 2.16, 1.62, 1.12, fill=INK, line=None)
    tf = txt(s, 0.7, 2.27, 1.36, 0.22)
    P(tf, "1 · CONFIGURE", size=8, bold=True, color=INDIGO_T)
    tf = txt(s, 0.7, 2.52, 1.36, 0.7)
    P(tf, "Create session — the bank picks Q1", size=8.4, color=WHITE, ls=1.1)
    arrow(s, 2.2, 2.7, 2.42, 2.7, color=INDIGO, width=1.5)
    # row 1
    step(2.45, 1.9, "2 · ASK", "Current question shown on screen · spoken aloud in voice mode (TTS)")
    step(5.85, 1.9, "3 · ANSWER", "Typed answer, or browser speech-to-text transcript")
    step(9.25, 1.9, "4 · SUBMIT", "POST /interviews/{id}/responses, then POST /responses/{id}/evaluate")
    arrow(s, 5.45, 2.65, 5.83, 2.65, color=INDIGO, width=1.5)
    arrow(s, 8.85, 2.65, 9.23, 2.65, color=INDIGO, width=1.5)
    # down
    arrow(s, 10.75, 3.42, 10.75, 4.0, color=INDIGO, width=1.5)
    # row 2 (right to left)
    step(9.25, 4.02, "5 · EVALUATE", "LLM returns strict JSON: six scores, feedback, interviewer reply, follow-up question, topic", hi=True)
    step(5.85, 4.02, "6 · STORE", "Validated (+1 repair retry) → evaluation saved; reply returned HTTP-only, never persisted")
    step(2.45, 4.02, "7 · NEXT QUESTION", "Topic allowlist → duplicate check → stored session-scoped; reply is spoken before the question")
    arrow(s, 9.25, 4.77, 8.87, 4.77, color=INDIGO, width=1.5)
    arrow(s, 5.85, 4.77, 5.47, 4.77, color=INDIGO, width=1.5)
    arrow(s, 3.95, 4.0, 3.95, 3.44, color=INDIGO, width=1.5)
    tf = txt(s, 4.04, 3.55, 1.0, 0.22)
    P(tf, "next turn", size=7.6, bold=True, color=INDIGO)
    # bottom cards
    cards = [
        ("Exit → report",
         "Budget reached (10m→5 · 20m→8 · 30m→10 · 45m→15 answers) or next_action = end → "
         "/report/:id, history and performance.", 0.55, 3.9, INK),
        ("Fallback path",
         "Malformed JSON → repair retry → still invalid: 502. The answer stays saved and the "
         "client loads the next question from the bank.", 4.6, 4.25, AMBER_D),
        ("Refresh-safe",
         "Stored current_question_id + session-scoped question rows let a reload resume exactly "
         "where the interview was.", 9.0, 3.78, INDIGO_D),
    ]
    for title, bodytext, x, w, color in cards:
        box(s, x, 5.82, w, 1.0, fill=WHITE, line=LINE)
        tf = txt(s, x + 0.18, 5.94, w - 0.36, 0.82)
        P(tf, title, size=9.8, bold=True, color=color, sa=3)
        P(tf, bodytext, size=8.7, color=MUTED, ls=1.1)
    notes(s, "This is the end-to-end workflow. Step 1 happens once. Steps 2 to 7 repeat every turn: "
             "ask, answer, submit, evaluate through the model, store the validated evaluation, "
             "choose and store the next question, then show it — looping back to step 2. Exit "
             "happens at the question budget or when the model says end. If the model fails, the "
             "answer is already saved and the bank provides the next question.")


def s10_data(prs):
    s = new_slide(prs, "data")
    header(s, 10, "03 · TECHNICAL APPROACH", "Data model — five core tables and one optional owner",
           "Everything the interviewer needs sits in relational rows; the model only ever sees a bounded, encoded prompt.")

    def table(x, y, w, h, name, rows):
        box(s, x, y, w, h, fill=WHITE, line=LINE)
        tf = txt(s, x + 0.14, y + 0.09, w - 0.24, 0.24)
        P(tf, name, size=10, bold=True, color=INK)
        line(s, x + 0.14, y + 0.38, x + w - 0.14, y + 0.38, color=LINE, width=0.75)
        tf = txt(s, x + 0.14, y + 0.44, w - 0.24, h - 0.48)
        for field, note in rows:
            P(tf, [(field + "  ", {"bold": True, "color": BODY, "size": 7.6, "font": MONO}),
                   (note, {"color": MUTED, "size": 7.7})], sa=1.2, ls=0.95)

    table(0.55, 1.9, 2.55, 1.72, "users",
          [("user_id", "PK"), ("name", ""), ("email", "unique"), ("password_hash", ""),
           ("created_at", "")])
    table(4.0, 1.9, 3.1, 2.38, "interview_sessions",
          [("session_id", "PK"), ("user_id", "FK, nullable (anonymous)"), ("job_role", ""),
           ("experience_level", ""), ("interview_type", ""), ("difficulty", ""),
           ("duration", "minutes"), ("mode", "text | voice"), ("status", "created → in_progress → completed"),
           ("current_question_id", "FK, nullable"), ("started_at", ""), ("completed_at", "")])
    table(8.0, 1.9, 2.45, 2.38, "questions",
          [("question_id", "PK"), ("category", "role | general"), ("interview_type", ""),
           ("topic", ""), ("difficulty", ""), ("question_text", ""), ("expected_concepts", "JSON"),
           ("evaluation_rubric", "JSON"), ("session_id", "FK, nullable · NULL = bank")])
    table(0.55, 4.58, 2.55, 1.72, "performance_history",
          [("record_id", "PK"), ("user_id", "FK"), ("session_id", "FK"), ("topic", ""),
           ("score", ""), ("recorded_at", "")])
    table(4.0, 4.58, 3.1, 1.72, "responses",
          [("response_id", "PK"), ("session_id", "FK"), ("question_id", "FK"),
           ("response_text", "nullable"), ("response_transcript", "nullable"), ("created_at", "")])
    table(8.0, 4.58, 2.45, 2.17, "evaluations",
          [("evaluation_id", "PK"), ("response_id", "FK, unique"), ("six scores", "ints 0–10 (correctness … communication)"),
           ("correct_concepts", "JSON"), ("feedback", "text"), ("missing_concepts", "JSON"),
           ("incorrect_claims", "JSON"), ("understanding_level", ""), ("next_action", ""),
           ("follow_up_question", "nullable")])
    # relationship arrows
    arrow(s, 3.1, 2.72, 3.98, 2.72, color=INDIGO, width=1.25)
    tf = txt(s, 3.02, 2.42, 1.06, 0.2)
    P(tf, "owns · optional", size=6.6, color=MUTED, align=PP_ALIGN.CENTER)
    arrow(s, 7.1, 2.72, 7.98, 2.72, color=INDIGO, width=1.25)
    tf = txt(s, 7.02, 2.42, 1.06, 0.2)
    P(tf, "generated", size=6.6, color=MUTED, align=PP_ALIGN.CENTER)
    tf = txt(s, 7.02, 2.9, 1.06, 0.2)
    P(tf, "nullable FK", size=6.4, color=FAINT, align=PP_ALIGN.CENTER)
    arrow(s, 1.82, 3.62, 1.82, 4.56, color=INDIGO, width=1.25)
    tf = txt(s, 1.9, 3.92, 0.7, 0.2)
    P(tf, "1 — *", size=6.6, color=MUTED)
    arrow(s, 5.1, 4.28, 5.1, 4.56, color=INDIGO, width=1.25)
    tf = txt(s, 5.18, 4.3, 0.7, 0.2)
    P(tf, "1 — *", size=6.6, color=MUTED)
    arrow(s, 8.0, 4.2, 7.12, 5.02, color=INDIGO, width=1.25)
    arrow(s, 7.1, 5.2, 7.98, 5.2, color=INDIGO, width=1.25)
    tf = txt(s, 7.1, 4.95, 0.88, 0.2)
    P(tf, "1 — 1", size=6.6, color=MUTED, align=PP_ALIGN.CENTER)
    # dark notes card
    box(s, 10.68, 1.9, 2.1, 4.85, fill=INK, line=None)
    tf = txt(s, 10.85, 2.05, 1.8, 0.22)
    P(tf, "DESIGN NOTES", size=8.4, bold=True, color=INDIGO_T)
    tf = txt(s, 10.85, 2.38, 1.78, 4.2)
    for lead, bodytext in [
        ("Bank vs generated — ",
         "session_id NULL marks the shared 60-question bank; a set value marks a question generated for that one session."),
        ("Never stored — ",
         "interviewer_reply is returned once over HTTP; the evaluation topic is validated but not persisted."),
        ("Display rule — ",
         "scores are stored 0–10; every screen converts with toPercent — display only, never rewritten."),
    ]:
        P(tf, [(lead, {"bold": True, "color": WHITE, "size": 8.2}),
               (bodytext, {"color": "D4D4D8", "size": 8.2})], sa=9, ls=1.12)
    notes(s, "Six tables. Users are optional — anonymous sessions have a null user_id. Sessions "
             "hold the configuration, status and the current question pointer. The questions table "
             "is special: bank rows have no session_id; generated next questions are stored with a "
             "session_id so they never pollute the shared bank. Responses belong to a session and "
             "a question; each response has one evaluation with six integer scores, concepts, "
             "feedback, next action and follow-up question.")


def s11_safety(prs):
    s = new_slide(prs, "safety")
    header(s, 11, "03 · TECHNICAL APPROACH", "Adaptive engine, conversational turn and safety nets",
           "Three small systems do the heavy lifting — and each has a fallback that keeps the interview moving.")
    cols = [
        ("ADAPTIVE ENGINE", "Deterministic, explainable picks", [
            "Bank pick: target difficulty first, then nearest easier before harder — never promote a distant level just for variety.",
            "Adaptive difficulty needs ≥2 evaluated answers: mean ≥ 8 → hard, ≤ 4 → easy, otherwise medium.",
            "Weak topics (mean below 6.0 / 10) are preferred when the next bank question is chosen.",
            "next_action follows the answer: follow_up · clarify · next_topic · end.",
        ]),
        ("CONVERSATIONAL TURN", "Every turn is generated", [
            "Last 3 Q/A turns are passed into the prompt as transcript history.",
            "Model returns a 1–2 sentence reply, a follow-up question and a validated topic.",
            "Reply is returned over HTTP only — never persisted. A topic outside the role allowlist falls back to the answered topic.",
            "Duplicate or missing next question → question bank fallback; next question stored session-scoped.",
        ]),
        ("SAFETY & RELIABILITY", "Failures have defined behaviour", [
            "Strict Pydantic schema + one repair retry for malformed model JSON.",
            "502 on LLM failure keeps the answer saved; the client continues from the question bank.",
            "Candidate answer is encoded as untrusted data — prompt-injection instructions are ignored.",
            "JWT (HS256) + owned sessions · one CORS origin · production refuses the default AUTH_SECRET.",
        ]),
    ]
    for i, (label, heading, bullets) in enumerate(cols):
        x = 0.55 + i * 4.185
        y, w, h = 1.92, 3.85, 3.88
        box(s, x, y, w, h, fill=WHITE, line=LINE)
        tf = txt(s, x + 0.24, y + 0.2, w - 0.48, 0.2)
        P(tf, label, size=8.2, bold=True, color=INDIGO)
        tf = txt(s, x + 0.24, y + 0.44, w - 0.48, 0.3)
        P(tf, heading, size=14.2, bold=True, color=INK)
        line(s, x + 0.24, y + 0.86, x + w - 0.24, y + 0.86, color=LINE, width=0.75)
        tf = txt(s, x + 0.24, y + 0.98, w - 0.46, h - 1.08)
        for b in bullets:
            P(tf, [("•  ", {"color": INDIGO, "bold": True}), (b, {"color": BODY})],
              size=9.5, sa=6, ls=1.12)
    box(s, 0.55, 6.02, 12.23, 0.56, fill=INDIGO_L, line=INDIGO_LL)
    tf = txt(s, 0.75, 6.12, 11.85, 0.4)
    P(tf, [("LIVE-TEST FIX   ", {"bold": True, "color": INDIGO, "size": 8.4}),
           ("Mixed interviews kept asking technical questions — the evaluation prompt never sent the "
            "session's interview type. Added the interview type + a per-type question rule; "
            "browser-verified, 111 tests green. (e9c82b4)", {"color": INK, "size": 9.2})], ls=1.08)
    notes(s, "Three mechanisms worth calling out. The adaptive engine is deterministic: it ranks "
             "bank questions by difficulty distance, prefers weak topics and only changes adaptive "
             "difficulty after at least two evaluated answers. The conversational turn passes the "
             "last three Q/A pairs and gets back a reply, follow-up and topic; the reply is never "
             "stored. Safety covers malformed JSON, LLM failure, prompt injection and auth. The "
             "band at the bottom is a real bug found in a live user test and fixed today.")


def s12_timeline(prs):
    s = new_slide(prs, "timeline")
    header(s, 12, "03 · TECHNICAL APPROACH", "Built in phases — six days from empty repo to tested release",
           "Each day shipped a vertical slice: backend first, then features, then a redesign, then docs.")
    nodes = [
        ("13 Dec", "P0–P4 · 7 commits", "Foundation → adaptive loop",
         "Scaffold, DB tables, 60-question bank, text Q&A loop, LLM evaluation on six dimensions, adaptive follow-ups and aggregated report.", "n"),
        ("14 Dec", "P5–P6 · 15 commits", "Voice, accounts, deploy prep, navy v1",
         "Browser TTS + STT, continuity fixes, performance page, JWT accounts, failure hardening, Render/Vercel configs, first full redesign.", "n"),
        ("15 Dec", "P6 · 7 commits", "Conversational interviewer",
         "Reply + generated next question every turn, consistency pass, re-speak bug fix with regression test, p6 acceptance evidence.", "n"),
        ("16 Dec", "rest day · 0", "Off",
         "No commits — work resumed on 17 Dec.", "off"),
        ("17 Dec", "R0–R6 · 1 commit", "Light Silicon Valley redesign",
         "New light tokens + UI kit, every screen restyled, hand-built SVG radar chart, 9 routes QA at 912 and 375 px, print checked.", "n"),
        ("18 Dec", "docs · 1 commit", "Docs, screenshots, publish",
         "README rewritten, 12 fresh screenshots in docs/evidence/r6, hardened .gitignore, pushed 15 commits to GitHub.", "n"),
        ("20 Dec", "fix · 1 commit", "Live-test fix",
         "Interview type added to the model prompt + regression test; mixed and HR sessions now match the selected interview type.", "hot"),
    ]
    stepw = 12.23 / 7
    for i, (date, tag_text, title, bodytext, kind) in enumerate(nodes):
        cx = 0.55 + (i + 0.5) * stepw
        cw = stepw - 0.12
        x = cx - cw / 2
        tf = txt(s, x, 1.92, cw, 0.28)
        P(tf, date, size=12.5, bold=True, color=INK, align=PP_ALIGN.CENTER)
        tf = txt(s, x, 2.22, cw, 0.22)
        P(tf, tag_text, size=7.8, bold=True, color=INDIGO if kind != "off" else MUTED, align=PP_ALIGN.CENTER)
        box(s, cx - 0.085, 2.79, 0.17, 0.17, fill=WHITE if kind == "off" else INDIGO,
            line=FAINT if kind == "off" else None, shape=MSO_SHAPE.OVAL)
        fill = SUBTLE if kind == "off" else (INDIGO_L if kind == "hot" else WHITE)
        edge = INDIGO if kind == "hot" else LINE
        box(s, x, 3.1, cw, 2.08, fill=fill, line=edge, lw=1.15 if kind == "hot" else 0.75)
        tf = txt(s, x + 0.12, 3.22, cw - 0.24, 0.4)
        P(tf, title, size=9.6, bold=True, color=INK, ls=1.0)
        tf = txt(s, x + 0.12, 3.66, cw - 0.24, 1.85)
        P(tf, bodytext, size=8.3, color=BODY if kind != "off" else MUTED, ls=1.12)
    line(s, 0.55 + 0.3, 2.875, 12.78 - 0.3, 2.875, color=LINE, width=2.0)
    for i in range(7):
        cx = 0.55 + (i + 0.5) * stepw
        box(s, cx - 0.085, 2.79, 0.17, 0.17,
            fill=WHITE if i == 3 else INDIGO, line=FAINT if i == 3 else None, shape=MSO_SHAPE.OVAL)
    stats = [("32", "commits on main"), ("6", "active days"), ("152", "tracked files"),
             ("111 + 88", "pytest + vitest passing"), ("17", "API routes")]
    for i, (big, small) in enumerate(stats):
        x = 0.55 + i * 2.48
        box(s, x, 5.5, 2.31, 0.84, fill=WHITE, line=LINE)
        tf = txt(s, x + 0.16, 5.59, 2.0, 0.34)
        P(tf, big, size=16, bold=True, color=INK)
        tf = txt(s, x + 0.16, 6.0, 2.0, 0.22)
        P(tf, small, size=8.2, color=MUTED)
    notes(s, "This is the implementation history. The first three days built the backend interview "
             "loop, then voice, accounts and deployment prep, then the conversational turn and "
             "consistency fixes. After a rest day, the app was redesigned in seven passes (R0 to "
             "R6) into the light Silicon Valley look, then documented and pushed. The last commit "
             "is today's live-test fix. Across the project: 32 commits, 152 tracked files, and "
             "111 backend + 88 frontend tests passing.")


def s13_prototype(prs):
    s = new_slide(prs, "prototype")
    header(s, 13, "03 · TECHNICAL APPROACH", "Prototype — working software, not mock-ups",
           "Screens captured from the running app after the redesign (headless Chrome, 912 px viewport).")
    browser(s, "08-interview-912.png", 0.55, 1.9, 6.85, 4.05, path_hint="interviewsim.app/interview/24")
    browser(s, "09-report-912.png", 7.58, 1.9, 5.2, 4.05, path_hint="interviewsim.app/report/22")
    tf = txt(s, 0.55, 6.03, 6.85, 0.34)
    P(tf, [("Live interview — ", {"bold": True, "color": INK, "size": 9.4}),
           ("Question 2 / 5, 10:00 / 10:00 budget, AI Interviewer caption bubble, response editor.",
            {"color": MUTED, "size": 9.2})], ls=1.05)
    tf = txt(s, 7.58, 6.03, 5.2, 0.44)
    P(tf, [("Completion report — ", {"bold": True, "color": INK, "size": 9.4}),
           ("77% overall (Review band), dimension breakdown, insights, score-chip answers; print-ready.",
            {"color": MUTED, "size": 9.2})], ls=1.05)
    tf = txt(s, 0.55, 6.62, 12.23, 0.26)
    P(tf, "9 pages  ·  17 API routes  ·  60 seeded questions across 39 topics  ·  "
          "12 current screenshots in docs/evidence/r6  ·  0 console errors at 912 and 375 px",
      size=9, color=MUTED, align=PP_ALIGN.CENTER)
    notes(s, "This is the prototype evidence: two real screens from the running app. On the left, "
             "the live interview screen with the photoreal AI interviewer, question counter, "
             "clamped timer and response editor. On the right, the completion report with the "
             "overall ring, six-dimension breakdown and answer-by-answer review. Twelve more "
             "screenshots are in docs/evidence/r6.")


ALL = [s07_stack, s08_arch, s09_loop, s10_data, s11_safety, s12_timeline, s13_prototype]
