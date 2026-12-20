"""Slides 14-20: feasibility (2), impact (2), research (2), closing."""
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN

from deck_kit import (
    AMBER_B, AMBER_D, AMBER_L, BODY, DARK_MUTED, EMER, EMER_B, EMER_L, FAINT, INDIGO,
    INDIGO_D, INDIGO_L, INDIGO_LL, INDIGO_T, INK, LINE, MUTED, SUBTLE, WHITE,
    box, header, new_slide, notes, P, tag, tag_width, txt,
)


def s14_feasibility(prs):
    s = new_slide(prs, "feasibility")
    header(s, 14, "04 · FEASIBILITY & VIABILITY", "Feasible today — the prototype proves the hard parts",
           "Technical risk is retired; remaining work is operational — accounts, keys and a real microphone.")
    cols = [
        ("TECHNICAL", "Working end to end", [
            "111 backend + 88 frontend tests passing; TypeScript check clean; production build OK.",
            "Strict API contract between SPA and FastAPI; all 9 routes checked at 912 and 375 px.",
            "Real LLM calls and browser runs captured in docs/evidence/r6.",
        ]),
        ("OPERATIONAL", "Runs in a browser", [
            "Nothing to install for candidates; text mode needs no microphone.",
            "SQLite locally, PostgreSQL in production via one DATABASE_URL.",
            "Deployment blueprints ready: Render API + Vercel frontend + hosted Postgres.",
        ]),
        ("ECONOMIC", "Free-tier friendly", [
            "Static frontend, one small API service, one managed Postgres database.",
            "One OpenAI-compatible key — swap providers through environment variables.",
            "Cost grows only with LLM calls per answer; no per-seat licences.",
        ]),
        ("SCHEDULE", "5 active days to v1", [
            "Phased delivery P0–P6, then a full R0–R6 redesign.",
            "A follow-up defect found in live testing shipped and was browser-verified the same day.",
            "What remains is configuration and hardening, not new architecture.",
        ]),
    ]
    for i, (label, heading, bullets) in enumerate(cols):
        x = 0.55 + i * 3.1
        y, w, h = 1.9, 2.93, 2.95
        box(s, x, y, w, h, fill=WHITE, line=LINE)
        tf = txt(s, x + 0.2, y + 0.2, w - 0.4, 0.2)
        P(tf, label, size=8.2, bold=True, color=INDIGO)
        tf = txt(s, x + 0.2, y + 0.44, w - 0.4, 0.3)
        P(tf, heading, size=14.2, bold=True, color=INK)
        tf = txt(s, x + 0.2, y + 0.92, w - 0.38, h - 1.02)
        for b in bullets:
            P(tf, [("•  ", {"color": INDIGO, "bold": True}), (b, {"color": BODY})],
              size=9.4, sa=6, ls=1.12)
    # honest status bands
    box(s, 0.55, 5.12, 5.98, 1.18, fill=EMER_L, line=EMER_B)
    tf = txt(s, 0.78, 5.26, 5.55, 0.92)
    P(tf, "✓  DONE & VERIFIED LOCALLY", size=8.6, bold=True, color=EMER, sa=4)
    P(tf, "Full interview loop · text + voice modes · accounts · reports · analytics · nine "
          "pages · tests · docs · pushed to GitHub.", size=9.4, color=BODY, ls=1.15)
    box(s, 6.8, 5.12, 5.98, 1.18, fill=AMBER_L, line=AMBER_B)
    tf = txt(s, 7.03, 5.26, 5.55, 0.98)
    P(tf, "◔  NOT YET — NEEDS ACCESS OR HARDWARE", size=8.6, bold=True, color=AMBER_D, sa=4)
    P(tf, "Live deployment (Neon / Render / Vercel accounts + keys) · real-hardware microphone and "
          "voice check · rotating the demo API key · rate limiting and password reset before public launch.",
      size=9.2, color=BODY, ls=1.12)
    notes(s, "Feasibility is no longer theoretical: the prototype works end to end, tests pass, "
             "build is clean, and it runs with free-tier hosting components plus one model key. "
             "Be honest about the last band: what is not done yet is deploying it, checking a real "
             "microphone, rotating the demo API key, and hardening for public launch.")


def s15_risks(prs):
    s = new_slide(prs, "risks")
    header(s, 15, "04 · FEASIBILITY & VIABILITY", "Risks and mitigations — designed to fail safely",
           "Every failure mode we could trigger has a defined behaviour; nothing silently loses a candidate's answer.")
    tf = txt(s, 0.72, 1.94, 3.0, 0.2)
    P(tf, "RISK", size=7.8, bold=True, color=MUTED)
    tf = txt(s, 3.95, 1.94, 5.0, 0.2)
    P(tf, "MITIGATION IN THE PRODUCT", size=7.8, bold=True, color=MUTED)
    tf = txt(s, 10.72, 1.94, 1.6, 0.2)
    P(tf, "STATUS", size=7.8, bold=True, color=MUTED)
    rows = [
        ("Model returns malformed JSON or times out",
         "Strict schema validation + one repair retry; otherwise 502 and the answer stays saved — the client loads the next bank question.",
         "Implemented", EMER_L, EMER),
        ("Generated question is off-topic or a duplicate",
         "Topic must be in the role + general allowlist; every asked question is normalised and compared; fallback is the question bank.",
         "Implemented", EMER_L, EMER),
        ("Mixed / HR sessions drift to technical questions",
         "Interview type added to the evaluation prompt with a per-type rule — found in a live user test, fixed and browser-verified.",
         "Fixed 20 Dec", EMER_L, EMER),
        ("Prompt injection inside a candidate's answer",
         "Answer passed as an untrusted JSON string; the system prompt instructs the model to ignore instructions inside it.",
         "Implemented", EMER_L, EMER),
        ("Slow synchronous LLM calls at scale",
         "Pending UI state; evaluation is idempotent and retry-safe. Next: background jobs and rate limiting.",
         "Partial", AMBER_L, AMBER_D),
        ("Public-launch abuse and account gaps",
         "JWT + owned sessions, single CORS origin, secrets only in server env, .env gitignored. No rate limiting, password reset or email verification yet.",
         "Planned", SUBTLE, MUTED),
    ]
    for i, (risk, fix, status, fill, color) in enumerate(rows):
        y = 2.22 + i * 0.73
        box(s, 0.55, y, 12.23, 0.68, fill=SUBTLE if i % 2 == 0 else WHITE, line=LINE, radius=0.05)
        tf = txt(s, 0.72, y + 0.11, 3.05, 0.5, anchor=MSO_ANCHOR.MIDDLE)
        P(tf, risk, size=9.8, bold=True, color=INK, ls=1.05)
        tf = txt(s, 3.95, y + 0.11, 6.55, 0.5, anchor=MSO_ANCHOR.MIDDLE)
        P(tf, fix, size=9.2, color=BODY, ls=1.08)
        c = tag(s, 10.72, y + 0.2, status, fill=fill, color=color, size=8.2, w=1.45, h=0.28)
    notes(s, "This table is our risk register. The first four rows are already implemented or "
             "fixed — malformed JSON, off-topic or duplicate questions, interview-type drift and "
             "prompt injection. The last two are consciously partial or planned: synchronous LLM "
             "latency at scale, and public-launch hardening such as rate limiting and password "
             "reset. The principle throughout is that an answer is never lost.")


def s16_impact(prs):
    s = new_slide(prs, "impact")
    header(s, 16, "05 · IMPACT & BENEFITS", "Who it serves — and the difference structured practice makes",
           "A free-to-run practice tool for anyone preparing for software interviews, and a reusable base for colleges.")
    audiences = [
        ("STUDENTS & JOB SEEKERS", "Candidates preparing for interviews",
         "Rehearse the full loop — setup, timed Q&A, reply, report — at any level, with immediate "
         "rubric feedback instead of waiting for a mock partner."),
        ("COLLEGES & PLACEMENT CELLS", "A consistent format for practice drives",
         "The same rubric for everyone, stored session history and printable reports make mock "
         "interview sessions easy to run and compare."),
        ("SELF-LEARNERS & CAREER SWITCHERS", "Targeted, repeatable practice",
         "Pick one of seven role paths, switch between text and voice, and let the dashboard "
         "surface weak topics and what to practise next."),
    ]
    for i, (label, title, bodytext) in enumerate(audiences):
        x, y, w, h = 0.55, 1.9 + i * 1.6, 5.5, 1.45
        box(s, x, y, w, h, fill=WHITE, line=LINE)
        tf = txt(s, x + 0.22, y + 0.13, w - 0.44, 0.2)
        P(tf, label, size=7.9, bold=True, color=INDIGO)
        tf = txt(s, x + 0.22, y + 0.34, w - 0.44, 0.26)
        P(tf, title, size=13, bold=True, color=INK)
        tf = txt(s, x + 0.22, y + 0.66, w - 0.44, 0.7)
        P(tf, bodytext, size=9.3, color=BODY, ls=1.12)
    # value panel
    px, py, pw, ph = 6.3, 1.9, 6.48, 4.65
    box(s, px, py, pw, ph, fill=WHITE, line=LINE)
    tf = txt(s, px + 0.22, py + 0.16, pw - 0.4, 0.22)
    P(tf, "VALUE CREATED", size=8.4, bold=True, color=INDIGO)
    values = [
        ("Accessible", "Runs in the browser. Anonymous mode starts without an account; text mode needs no microphone."),
        ("Actionable feedback", "Six rubric dimensions, concrete concept gaps and weakest topics — not just one grade."),
        ("Realistic conversation", "The interviewer reacts to what you said, asks follow-ups and adapts difficulty turn by turn."),
        ("Low-cost & portable", "Free-tier deployable (Render + Vercel + Neon), one OpenAI-compatible key, no vendor lock-in."),
    ]
    for i, (title, bodytext) in enumerate(values):
        col, row = i % 2, i // 2
        tx = px + 0.22 + col * 3.06
        ty = py + 0.5 + row * 1.95
        box(s, tx, ty, 2.98, 1.85, fill=SUBTLE, line=LINE)
        tf = txt(s, tx + 0.16, ty + 0.18, 2.66, 0.26)
        P(tf, title, size=11.8, bold=True, color=INK)
        tf = txt(s, tx + 0.16, ty + 0.54, 2.66, 1.22)
        P(tf, bodytext, size=9.6, color=BODY, ls=1.16)
    tf = txt(s, 0.55, 6.68, 12.23, 0.24)
    P(tf, "Evidence today is the local prototype and test suite — no external user study or usage analytics has been collected yet.",
      size=8.4, color=MUTED, align=PP_ALIGN.CENTER)
    notes(s, "Three audiences: students and job seekers who lack a mock partner, colleges and "
             "placement cells that want one consistent format, and self-learners switching roles. "
             "The value is accessible, actionable, realistic and cheap to run. Be transparent: we "
             "have not run a user study yet — the evidence is the working prototype and test suite.")


def s17_roadmap(prs):
    s = new_slide(prs, "roadmap")
    header(s, 17, "05 · IMPACT & BENEFITS", "From project to product — the next three horizons",
           "What is left is mostly operational hardening; the architecture is already shaped for it.")
    cols = [
        ("NOW · DEPLOY", INDIGO_L, INDIGO, "Ship the hosted version", [
            "Create Neon Postgres and set DATABASE_URL (sslmode=require).",
            "Deploy the API on Render from render.yaml; set LLM_BASE_URL, LLM_MODEL, LLM_API_KEY.",
            "Deploy the frontend on Vercel (SPA rewrite) and set FRONTEND_ORIGIN to its URL.",
            "Run real-microphone voice checks; rotate the demo API key used during development.",
        ]),
        ("NEXT · HARDEN", SUBTLE, INK, "Close the public-launch gaps", [
            "Rate limiting on evaluation and auth endpoints.",
            "Password reset and email verification.",
            "Move evaluation to background jobs with status polling.",
            "Alembic migrations; emit report fields already typed: correct / incorrect concepts, interviewer reply.",
        ]),
        ("LATER · GROW", EMER_L, EMER, "Widen practice coverage", [
            "Grow the bank beyond 60 questions across the 7 role paths and 39 topics.",
            "More analytics: topic trends over time, session-over-session comparisons.",
            "Configurable rubrics and additional question types.",
            "Accessibility and internationalisation pass.",
        ]),
    ]
    for i, (label, fill, color, heading, bullets) in enumerate(cols):
        x = 0.55 + i * 4.185
        y, w, h = 1.9, 3.85, 4.0
        box(s, x, y, w, h, fill=WHITE, line=LINE)
        c = box(s, x + 0.24, y + 0.22, tag_width(label, 8) + 0.05, 0.27, fill=fill, line=LINE, radius=0.5)
        from deck_kit import shape_text
        shape_text(c, label, size=8, color=color, bold=True)
        tf = txt(s, x + 0.24, y + 0.62, w - 0.48, 0.32)
        P(tf, heading, size=14.5, bold=True, color=INK)
        tf = txt(s, x + 0.24, y + 1.12, w - 0.46, h - 1.25)
        for b in bullets:
            P(tf, [("•  ", {"color": INDIGO, "bold": True}), (b, {"color": BODY})],
              size=9.6, sa=7, ls=1.15)
    tf = txt(s, 0.55, 6.12, 12.23, 0.26)
    P(tf, [("Guiding rules stay fixed: ", {"bold": True, "color": INK}),
           ("an answer is never lost, and the report is practice feedback — not a hiring decision.",
            {"color": MUTED})], size=9.4, align=PP_ALIGN.CENTER)
    notes(s, "The roadmap has three horizons. Now: deploy to Neon, Render and Vercel, test voice on "
             "real hardware and rotate the demo key. Next: harden for public use with rate limiting, "
             "password reset, email verification, background jobs and migrations. Later: grow the "
             "question bank, analytics and configuration. Two rules never change: never lose an "
             "answer, and keep the report as practice feedback, not a hiring decision.")


def s18_research(prs):
    s = new_slide(prs, "research")
    header(s, 18, "06 · RESEARCH & REFERENCES", "Grounded in practice research, standards and open documentation",
           "The scoring and safety choices map to established ideas rather than being invented for the demo.")
    # left: research -> design
    lx, ly, lw, lh = 0.55, 1.9, 5.9, 4.5
    box(s, lx, ly, lw, lh, fill=WHITE, line=LINE)
    tf = txt(s, lx + 0.24, ly + 0.16, lw - 0.4, 0.22)
    P(tf, "WHY THE DESIGN LOOKS THE WAY IT DOES", size=8.4, bold=True, color=INDIGO)
    items = [
        ("DELIBERATE PRACTICE", "Ericsson, Krampe & Tesch-Römer (1993)",
         "Focused repetition with immediate, specific feedback builds expertise → every answer is scored and explained at once; trends track weak topics."),
        ("BEHAVIOURAL INTERVIEWING", "STAR — Situation, Task, Action, Result",
         "A shared structure for experience questions → a behavioural interview type with rubric cues for concrete past examples."),
        ("RUBRIC-BASED ASSESSMENT", "Same criteria for every answer",
         "Comparable feedback across sessions → six dimensions stored 0–10 and shown as % across live screen, report and radar."),
        ("OWASP LLM01 · PROMPT INJECTION", "Treat model input as untrusted data",
         "The candidate's answer is encoded as data; the system prompt instructs the model to ignore instructions inside it."),
    ]
    for i, (label, title, bodytext) in enumerate(items):
        y = ly + 0.5 + i * 0.97
        tf = txt(s, lx + 0.24, y, lw - 0.46, 0.2)
        P(tf, label, size=7.6, bold=True, color=INDIGO)
        tf = txt(s, lx + 0.24, y + 0.19, lw - 0.46, 0.24)
        P(tf, title, size=10.4, bold=True, color=INK)
        tf = txt(s, lx + 0.24, y + 0.44, lw - 0.46, 0.5)
        P(tf, bodytext, size=8.8, color=BODY, ls=1.1)
    # right: docs
    rx, ry, rw, rh = 6.7, 1.9, 6.08, 4.5
    box(s, rx, ry, rw, rh, fill=WHITE, line=LINE)
    tf = txt(s, rx + 0.24, ry + 0.16, rw - 0.4, 0.22)
    P(tf, "DOCS & STANDARDS BEHIND THE BUILD", size=8.4, bold=True, color=INDIGO)
    docs = [
        ("FastAPI & Pydantic v2", "typed REST routes and strict JSON contracts"),
        ("SQLAlchemy 2", "ORM models and database sessions"),
        ("React 19 + Vite", "SPA structure, routing and state"),
        ("MDN Web Speech API", "browser speech recognition and synthesis"),
        ("Google Gemini API (OpenAI compatibility)", "the model endpoint and JSON responses"),
        ("OWASP Top 10 for LLM Applications", "prompt-injection and LLM risk awareness"),
        ("Render Blueprints + Vercel rewrites", "deployment configs kept in the repo"),
        ("Neon / PostgreSQL documentation", "hosted database configuration"),
    ]
    tf = txt(s, rx + 0.24, ry + 0.52, rw - 0.46, rh - 0.95)
    for name, note in docs:
        P(tf, [("•  ", {"color": INDIGO, "bold": True}),
               (name, {"color": INK, "bold": True, "size": 9.4}),
               ("  —  " + note, {"color": MUTED, "size": 9.4})], sa=6, ls=1.1)
    tf = txt(s, rx + 0.24, ry + rh - 0.34, rw - 0.46, 0.22)
    P(tf, "Full links and citations on the next slide →", size=8.4, bold=True, color=INDIGO)
    notes(s, "The design is grounded in a few well-known ideas. Deliberate practice motivates "
             "immediate, specific feedback on every attempt. STAR explains the behavioural "
             "question type. Rubric-based assessment motivates using the same six dimensions "
             "everywhere. OWASP's LLM prompt-injection guidance explains why the candidate's text "
             "is treated as untrusted data. The right column lists the documentation the stack "
             "relies on; full links follow.")


def s19_references(prs):
    s = new_slide(prs, "references")
    header(s, 19, "06 · RESEARCH & REFERENCES", "References & source links")
    # left: project + research
    lx, ly, lw, lh = 0.55, 1.52, 5.9, 5.22
    box(s, lx, ly, lw, lh, fill=WHITE, line=LINE)
    tf = txt(s, lx + 0.24, ly + 0.16, lw - 0.4, 0.22)
    P(tf, "PROJECT & RESEARCH SOURCES", size=8.4, bold=True, color=INDIGO)
    tf = txt(s, lx + 0.24, ly + 0.5, lw - 0.46, lh - 0.62)
    P(tf, [("1.  ", {"color": INDIGO, "bold": True}),
           ("InterviewSim repository", {"bold": True, "color": INK}),
           (" — github.com/rajmurade/interviewsim",
            {"color": INDIGO_D, "link": "https://github.com/rajmurade/interviewsim"})], size=10.2, sa=5, ls=1.1)
    P(tf, [("2.  ", {"color": INDIGO, "bold": True}),
           ("Project docs", {"bold": True, "color": INK}),
           (" — docs/design-system.md · docs/evidence/r6 · InterviewSim_Project_Blueprint.md",
            {"color": MUTED})], size=10.2, sa=9, ls=1.1)
    P(tf, [("3.  ", {"color": INDIGO, "bold": True}),
           ("Ericsson, K. A., Krampe, R. T., & Tesch-Römer, C. (1993). ", {"bold": True, "color": INK}),
           ("The role of deliberate practice in the acquisition of expert performance. Psychological Review, 100(3), 363–406. ",
            {"color": BODY}),
           ("doi.org/10.1037/0033-295X.100.3.363",
            {"color": INDIGO_D, "link": "https://doi.org/10.1037/0033-295X.100.3.363"})], size=10.2, sa=9, ls=1.1)
    P(tf, [("4.  ", {"color": INDIGO, "bold": True}),
           ("OWASP Top 10 for LLM Applications", {"bold": True, "color": INK}),
           (" — genai.owasp.org/llm-top-10/",
            {"color": INDIGO_D, "link": "https://genai.owasp.org/llm-top-10/"})], size=10.2, sa=9, ls=1.1)
    P(tf, [("5.  ", {"color": INDIGO, "bold": True}),
           ("STAR method", {"bold": True, "color": INK}),
           (" — Situation, Task, Action, Result (behavioural interviewing) — en.wikipedia.org/wiki/STAR_method",
            {"color": INDIGO_D, "link": "https://en.wikipedia.org/wiki/STAR_method"})], size=10.2, sa=9, ls=1.1)
    P(tf, "InterviewSim_Project_Blueprint.md is the milestone brief followed during the build; "
          "docs/design-system.md records the final design tokens and component rules.",
      size=8.2, color=MUTED, sb=6, ls=1.1)
    # right: technical docs
    rx, ry, rw, rh = 6.7, 1.52, 6.08, 5.22
    box(s, rx, ry, rw, rh, fill=WHITE, line=LINE)
    tf = txt(s, rx + 0.24, ry + 0.16, rw - 0.4, 0.22)
    P(tf, "TECHNICAL DOCUMENTATION", size=8.4, bold=True, color=INDIGO)
    docs = [
        ("FastAPI", "fastapi.tiangolo.com", "https://fastapi.tiangolo.com/"),
        ("Pydantic v2", "docs.pydantic.dev/latest", "https://docs.pydantic.dev/latest/"),
        ("SQLAlchemy 2.0", "docs.sqlalchemy.org/en/20", "https://docs.sqlalchemy.org/en/20/"),
        ("React", "react.dev", "https://react.dev/"),
        ("Tailwind CSS v4", "tailwindcss.com/docs", "https://tailwindcss.com/docs"),
        ("MDN · Web Speech API", "developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API",
         "https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API"),
        ("Google Gemini API · OpenAI compatibility", "ai.google.dev/gemini-api/docs/openai",
         "https://ai.google.dev/gemini-api/docs/openai"),
        ("Render · Blueprint spec", "render.com/docs/blueprint-spec", "https://render.com/docs/blueprint-spec"),
        ("Vercel · Rewrites", "vercel.com/docs/rewrites", "https://vercel.com/docs/rewrites"),
        ("Neon · Postgres docs", "neon.com/docs", "https://neon.com/docs"),
    ]
    tf = txt(s, rx + 0.24, ry + 0.5, rw - 0.46, rh - 0.95)
    for i, (name, display, url) in enumerate(docs):
        P(tf, [(f"{i + 6}.  ", {"color": INDIGO, "bold": True}),
               (name, {"bold": True, "color": INK}),
               (" — ", {"color": MUTED}),
               (display, {"color": INDIGO_D, "link": url})], size=10.2, sa=6, ls=1.08)
    tf = txt(s, rx + 0.24, ry + rh - 0.34, rw - 0.46, 0.22)
    P(tf, "All links accessed December 2026.", size=8.2, color=MUTED)
    notes(s, "This slide has every source link. Project sources are the GitHub repository, the "
             "design-system document, the r6 screenshot evidence and the project blueprint. "
             "Research sources are Ericsson's 1993 deliberate-practice paper, the OWASP Top 10 "
             "for LLM applications and the STAR method. The right column lists the documentation "
             "for every technology in the stack.")


def s20_thanks(prs):
    s = new_slide(prs, "thanks", INK)
    tag(s, 0.75, 0.9, "INTERVIEWSIM · DEC 2026", fill=INDIGO, color=WHITE, size=9, w=2.3, h=0.32)
    tf = txt(s, 0.75, 1.45, 7.5, 1.05)
    P(tf, "Thank you.", size=56, bold=True, color=WHITE)
    tf = txt(s, 0.75, 2.62, 7.5, 0.45)
    P(tf, "Questions — or a live demo?", size=22, bold=True, color=INDIGO_T)
    tf = txt(s, 0.75, 3.25, 6.6, 0.5)
    P(tf, "Practice. Improve. Get Hired.", size=13.5, bold=True, color=WHITE)
    x = 0.75
    for fact in ("60 seeded questions", "6 scored dimensions", "111 + 88 tests passing"):
        w = tag_width(fact, 8.5, pad=0.34)
        tag(s, x, 4.05, fact, fill="18181B", color="D4D4D8", size=8.5, w=w, h=0.3, line="27272A")
        x += w + 0.14
    from deck_kit import line
    line(s, 0.75, 5.9, 7.5, 5.9, color="27272A", width=0.75)
    tf = txt(s, 0.75, 6.05, 7.0, 0.3)
    P(tf, [("Repository   ", {"color": FAINT, "size": 10}),
           ("github.com/rajmurade/interviewsim",
            {"color": "D4D4D8", "size": 10, "link": "https://github.com/rajmurade/interviewsim"})], size=10)
    tf = txt(s, 0.75, 6.36, 7.0, 0.3)
    P(tf, "Practice feedback, not a hiring decision.", size=9.5, color=FAINT)
    # recap list right
    tf = txt(s, 8.6, 1.0, 4.2, 0.24)
    P(tf, "THE SIX STAGES", size=8.4, bold=True, color=INDIGO_T)
    recap = ["Introduction", "Proposed Solution", "Technical Approach",
             "Feasibility & Viability", "Impact & Benefits", "Research & References"]
    tf = txt(s, 8.6, 1.36, 4.2, 3.6)
    for i, item in enumerate(recap):
        P(tf, [(f"0{i + 1}   ", {"color": INDIGO_T, "bold": True, "size": 10.5}),
               (item, {"color": WHITE, "size": 12.5, "bold": i == 0})], sa=11)
    notes(s, "Close with the repository link and the disclaimer: practice feedback, not a hiring "
             "decision. Offer either questions or a quick live demo of a mixed interview.")


ALL = [s14_feasibility, s15_risks, s16_impact, s17_roadmap, s18_research, s19_references, s20_thanks]
