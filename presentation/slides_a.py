"""Slides 1-6: title, agenda, introduction (2), proposed solution (2)."""
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN

from deck_kit import (
    AMBER, BODY, FAINT, INDIGO, INDIGO_L, INDIGO_T, INK, LINE, MUTED, SUBTLE, WHITE,
    INDIGO_LL, box, browser, header, new_slide, notes, P, tag, tag_width, txt,
)


def s01_title(prs):
    s = new_slide(prs, "title", INK)
    tag(s, 0.75, 0.9, "COLLEGE PROJECT  ·  FULL-STACK + AI", fill=INDIGO, color=WHITE, size=9,
        w=3.3, h=0.32)
    tf = txt(s, 0.75, 1.4, 6.6, 1.05)
    P(tf, "InterviewSim", size=58, bold=True, color=WHITE)
    tf = txt(s, 0.75, 2.55, 6.6, 0.45)
    P(tf, "Practice. Improve. Get Hired.", size=21, bold=True, color=INDIGO_T)
    tf = txt(s, 0.75, 3.2, 6.15, 1.7)
    P(tf, "The AI mock interviewer for software-engineering candidates.", size=15, bold=True,
      color=WHITE, sa=8)
    P(tf, "Choose a role, level, interview type, difficulty, duration and text or voice mode. "
          "Answer questions, get six-dimension scores, a conversational reply and a generated "
          "next question — then a full performance report.", size=11.2, color="A1A1AA", ls=1.3)
    x = 0.75
    for fact in ("60 seeded questions", "6 scored dimensions", "Text + voice"):
        w = tag_width(fact, 8.5, pad=0.34)
        tag(s, x, 5.35, fact, fill="18181B", color="D4D4D8", size=8.5, w=w, h=0.3, line="27272A")
        x += w + 0.14
    from deck_kit import line
    line(s, 0.75, 6.05, 6.5, 6.05, color="27272A", width=0.75)
    tf = txt(s, 0.75, 6.2, 6.5, 0.3)
    P(tf, [("Dec 2026   ·   ", {"color": FAINT, "size": 10}),
           ("github.com/rajmurade/interviewsim",
            {"color": "D4D4D8", "size": 10, "link": "https://github.com/rajmurade/interviewsim"})],
      size=10)
    browser(s, "01-home-912.png", 7.45, 1.12, 5.15, 4.95, path_hint="interviewsim.app")
    tf = txt(s, 7.45, 6.18, 5.15, 0.3)
    P(tf, "Working prototype — home page (light UI, 912 px capture)", size=9, color=FAINT)
    notes(s, "InterviewSim is a full-stack AI interview simulator for software-engineering roles. "
             "Candidates configure a mock interview, answer questions by typing or speaking, and "
             "get six-dimension scoring, a conversational reply, a generated next question, and a "
             "final report with history and analytics. Practice feedback, not a hiring decision.")


def s02_agenda(prs):
    s = new_slide(prs, "agenda")
    tag(s, 0.55, 0.33, "OVERVIEW · SIX STAGES")
    tf = txt(s, 0.55, 0.68, 12.23, 0.55)
    P(tf, "Six stages, one working product", size=25, bold=True, color=INK)
    tf = txt(s, 0.55, 1.2, 12.23, 0.3)
    P(tf, "During the slideshow, click any card to jump to that stage — and use “Agenda” to come back.",
      size=11.5, color=BODY)
    cards = [
        ("01", "problem", "Introduction",
         "The practice gap: why interview rehearsal is hard to get — and harder to judge.", "stage 1"),
        ("02", "solution", "Proposed Solution",
         "An interviewer in the loop that scores every answer, replies and picks the next question.", "stage 2"),
        ("03", "technical", "Technical Approach",
         "Stack, system architecture, the turn loop, data model, build timeline and prototype evidence.", "stage 3"),
        ("04", "feasibility", "Feasibility & Viability",
         "What is already proven, what can break, and how the design absorbs each failure.", "stage 4"),
        ("05", "impact", "Impact & Benefits",
         "Who it serves, the value it creates, and the roadmap from project to product.", "stage 5"),
        ("06", "research", "Research & References",
         "Practice research, open standards and the documentation behind the build.", "stage 6"),
    ]
    for i, (num, key, title, desc, jump) in enumerate(cards):
        col, row = i % 3, i // 3
        x = 0.55 + col * 4.185
        y = 1.66 + row * 2.08
        w, h = 3.85, 1.9
        box(s, x, y, w, h, fill=WHITE, line=LINE)
        tf = txt(s, x + 0.26, y + 0.2, 0.7, 0.45)
        P(tf, num, size=21, bold=True, color=INDIGO)
        tf = txt(s, x + 0.78, y + 0.24, w - 1.0, 0.35)
        P(tf, title, size=15.5, bold=True, color=INK)
        tf = txt(s, x + 0.26, y + 0.78, w - 0.52, 0.72)
        P(tf, desc, size=10.3, color=BODY, ls=1.15)
        tf = txt(s, x + 0.26, y + 1.54, w - 0.52, 0.24)
        P(tf, [("Jump to " + jump + "  →",
                {"color": INDIGO, "size": 8.75, "bold": True, "slide": key})], size=8.75)
    box(s, 0.55, 5.92, 12.23, 0.92, fill=SUBTLE, line=LINE)
    facts = [
        ("60", "seeded questions · 39 topics"),
        ("17", "REST API routes"),
        ("6", "scored rubric dimensions"),
        ("9", "application pages"),
        ("111 + 88", "passing backend + frontend tests"),
    ]
    for i, (big, small) in enumerate(facts):
        x = 0.55 + 0.28 + i * 2.446
        tf = txt(s, x, 6.0, 2.3, 0.34)
        P(tf, big, size=17, bold=True, color=INK)
        tf = txt(s, x, 6.38, 2.3, 0.24)
        P(tf, small, size=8.4, color=MUTED)
    notes(s, "The deck follows six stages. Stage 1 frames the problem and the product; stage 2 "
             "explains the solution; stage 3 is the technical deep-dive; stage 4 is feasibility "
             "and risk; stage 5 covers impact and the roadmap; stage 6 lists research grounding "
             "and references. The agenda cards are clickable in slideshow mode.")


def s03_problem(prs):
    s = new_slide(prs, "problem")
    header(s, 3, "01 · INTRODUCTION", "The problem: nobody to interview you, no rubric to tell you why",
           "Mock interviews are the best preparation — and the hardest practice to get.")
    cards = [
        ("01", "No practice partner",
         "A realistic mock needs someone who knows the role, asks follow-up questions and is "
         "available when the candidate is ready. Most learners practise alone — or not at all."),
        ("02", "Static banks don't listen",
         "Question lists and recorded answers cannot move the difficulty, react to what you "
         "actually said, or follow up on a vague point."),
        ("03", "Feedback is too vague",
         "“Good answer” is not actionable. Without one consistent rubric, candidates can't see "
         "which dimension or topic is holding them back."),
    ]
    for i, (num, title, bodytext) in enumerate(cards):
        x = 0.55 + i * 4.185
        y, w, h = 1.98, 3.85, 3.32
        box(s, x, y, w, h, fill=WHITE, line=LINE)
        circ = box(s, x + 0.28, y + 0.28, 0.5, 0.5, fill=INDIGO_L, shape=MSO_SHAPE.OVAL)
        tf = txt(s, x + 0.28, y + 0.39, 0.5, 0.26)
        P(tf, num, size=12, bold=True, color=INDIGO, align=PP_ALIGN.CENTER)
        tf = txt(s, x + 0.28, y + 1.0, w - 0.56, 0.4)
        P(tf, title, size=17, bold=True, color=INK)
        tf = txt(s, x + 0.28, y + 1.5, w - 0.56, 1.6)
        P(tf, bodytext, size=11.6, color=BODY, ls=1.22)
    box(s, 0.55, 5.62, 12.23, 0.98, fill=INK, line=None)
    tf = txt(s, 0.9, 5.8, 8.5, 0.6, anchor=MSO_ANCHOR.MIDDLE)
    P(tf, [("The gap   ", {"color": INDIGO_T, "bold": True, "size": 10}),
           ("a practice interview that behaves like an interviewer and grades like a rubric.",
            {"color": WHITE, "bold": True, "size": 14.5})])
    pill = box(s, 9.55, 5.93, 2.95, 0.36, fill="1C1C22", line="3F3F46", radius=0.5)
    from deck_kit import shape_text
    shape_text(pill, "Practice feedback, not a hiring decision.", size=8.6, color=INDIGO_T, bold=True)
    notes(s, "Frame the gap in three parts: access to a realistic mock partner, the inability of "
             "static question banks to adapt or listen, and the lack of structured feedback. "
             "The product's response is in the bottom band: behave like an interviewer and grade "
             "like a rubric — while staying practice feedback, not a hiring decision.")


def s04_what(prs):
    s = new_slide(prs, "what")
    header(s, 4, "01 · INTRODUCTION", "What is InterviewSim?",
           "A browser app that runs a timed, adaptive mock interview for software roles — then "
           "returns a structured performance report.")
    tiles = [
        ("JOB ROLE", "7 role paths",
         "Python · Frontend · Backend · Full-stack · Data Analyst · Data Scientist · ML Engineer"),
        ("EXPERIENCE LEVEL", "Beginner · Intermediate · Advanced",
         "shown as L3 / L5 / L7 level tags; stored values unchanged"),
        ("INTERVIEW TYPE", "Technical · Coding · HR · Behavioural · Mixed",
         "mixed alternates technical with HR and behavioural"),
        ("DIFFICULTY", "Easy · Medium · Hard · Adaptive",
         "adaptive starts at medium and shifts on accumulated evidence"),
        ("DURATION", "10 / 20 / 30 / 45 minutes",
         "question budget: 5 / 8 / 10 / 15 answers"),
        ("MODE", "Text or Voice",
         "browser speech recognition + speech synthesis"),
    ]
    for i, (label, value, sub) in enumerate(tiles):
        col, row = i % 2, i // 2
        x = 0.55 + col * 2.89
        y = 1.94 + row * 1.04
        box(s, x, y, 2.8, 0.96, fill=WHITE, line=LINE)
        tf = txt(s, x + 0.14, y + 0.11, 2.52, 0.18)
        P(tf, label, size=7.6, bold=True, color=INDIGO)
        tf = txt(s, x + 0.14, y + 0.3, 2.56, 0.24)
        P(tf, value, size=8.8 if label == "INTERVIEW TYPE" else 10.3, bold=True, color=INK)
        tf = txt(s, x + 0.14, y + (0.64 if label == "INTERVIEW TYPE" else 0.56), 2.52, 0.36)
        P(tf, sub, size=7.9, color=MUTED, ls=1.0)
    tf = txt(s, 0.55, 5.2, 5.6, 0.22)
    P(tf, "SIX SCORED DIMENSIONS  —  stored 0–10 per answer, displayed as whole percentages",
      size=8.2, bold=True, color=MUTED)
    dims = ["Technical Knowledge", "Problem Solving", "Conceptual Understanding",
            "Communication", "Completeness", "Practical Application"]
    for i, dim in enumerate(dims):
        col, row = i % 3, i // 3
        x = 0.55 + col * 1.94
        y = 5.48 + row * 0.4
        c = box(s, x, y, 1.86, 0.33, fill=SUBTLE, line=LINE, radius=0.5)
        from deck_kit import shape_text
        shape_text(c, dim, size=8.3, color=INK, bold=True)
    tf = txt(s, 0.55, 6.34, 5.7, 0.3)
    P(tf, "Every turn also returns written feedback, a conversational reply and a next question.",
      size=9, color=MUTED)
    browser(s, "04-setup-912.png", 6.7, 1.66, 6.08, 4.85, path_hint="interviewsim.app/setup")
    tf = txt(s, 6.7, 6.58, 6.08, 0.26)
    P(tf, "Setup — six choices with a live selection summary.", size=9, color=FAINT)
    notes(s, "Six choices configure the interview: role, level, interview type, difficulty, "
             "duration and mode. Durations map to question budgets (5/8/10/15). Every answer is "
             "scored on six dimensions — stored 0–10, displayed as percentages — and the turn "
             "returns feedback, a reply and the next question.")


def s05_solution(prs):
    s = new_slide(prs, "solution")
    header(s, 5, "02 · PROPOSED SOLUTION", "The idea: an interviewer in the loop",
           "Each answer triggers one full turn: score it, respond to it, and decide what to ask next.")
    nodes = [
        ("01", "You answer", "Typed text, or a browser speech-to-text transcript"),
        ("02", "LLM evaluates", "Six dimensions scored 0–10, missing concepts, written feedback"),
        ("03", "Interviewer replies", "1–2 spoken-style sentences that react to your answer"),
        ("04", "Next question", "Generated from the conversation, topic-checked, stored for this session"),
    ]
    xs = [0.55, 3.712, 6.874, 10.036]
    for i, (num, title, desc) in enumerate(nodes):
        x = xs[i]
        hi = i == 1
        box(s, x, 1.98, 2.75, 1.38, fill=INDIGO_L if hi else WHITE,
            line=INDIGO if hi else LINE, lw=1.25 if hi else 0.75)
        pill = box(s, x + 0.17, 2.13, 0.38, 0.24, fill=INDIGO if hi else INDIGO_L, radius=0.5)
        from deck_kit import shape_text
        shape_text(pill, num, size=8, color=WHITE if hi else INDIGO, bold=True, pad=0.02)
        tf = txt(s, x + 0.17, 2.45, 2.42, 0.28)
        P(tf, title, size=14, bold=True, color=INK)
        tf = txt(s, x + 0.17, 2.8, 2.42, 0.5)
        P(tf, desc, size=9.6, color=BODY, ls=1.08)
    from deck_kit import arrow
    for i in range(3):
        arrow(s, xs[i] + 2.78, 2.67, xs[i + 1] - 0.05, 2.67, color=INDIGO, width=1.5)
    band = box(s, 0.55, 3.54, 12.23, 0.38, fill=SUBTLE, line=LINE, radius=0.5)
    from deck_kit import shape_text
    shape_text(band, [("↻  ", {"color": INDIGO, "bold": True, "size": 11}),
                      ("one turn = evaluate + reply + next question", {"color": INK, "bold": True, "size": 9.5}),
                      ("     ·     repeats until the question budget is reached or next_action = end",
                       {"color": MUTED, "size": 9.5})])
    cards = [
        ("Conversational by design",
         "Every turn returns a spoken-style reply, a follow-up question and a validated topic. "
         "The next question is grounded in the last 3 Q/A turns — not a fixed script."),
        ("Rubric-first scoring",
         "The same six dimensions for every answer: Technical Knowledge, Problem Solving, "
         "Conceptual Understanding, Communication, Completeness, Practical Application. 0–10 "
         "stored, shown as %."),
        ("Adaptive path",
         "Difficulty moves on accumulated evidence, weak topics (mean below 6/10) get priority, "
         "and vague answers earn follow-up questions."),
        ("Failure-safe design",
         "Malformed model output is rejected and retried; a 502 keeps the answer saved and falls "
         "back to the question bank. Answers are never lost."),
    ]
    for i, (title, bodytext) in enumerate(cards):
        x = 0.55 + i * 3.1
        y, w, h = 4.14, 2.93, 2.16
        box(s, x, y, w, h, fill=WHITE, line=LINE)
        tf = txt(s, x + 0.2, y + 0.2, w - 0.4, 0.3)
        P(tf, title, size=13, bold=True, color=INK)
        tf = txt(s, x + 0.2, y + 0.6, w - 0.4, 1.4)
        P(tf, bodytext, size=9.9, color=BODY, ls=1.15)
    notes(s, "This is the core idea. Instead of a static question list, every answer goes through "
             "one model turn: evaluation on six dimensions, a conversational reply, and a generated "
             "next question with a validated topic. The loop repeats until the question budget or "
             "an end action. Four design choices make it different: conversation, rubric scoring, "
             "adaptivity and failure-safe fallbacks.")


def s06_screens(prs):
    s = new_slide(prs, "screens")
    header(s, 6, "02 · PROPOSED SOLUTION", "From setup to insight in five screens")
    cards = [
        ("04-setup-912.png", "STEP 01 · SETUP", "Set up your interview",
         "Six choices define role, level, type, difficulty, duration and mode — with a live summary bar."),
        ("08-interview-912.png", "STEP 02 · LIVE INTERVIEW", "Live interview",
         "Timed Q&A with the on-screen AI interviewer. Type answers or speak; voice mode speaks questions and replies."),
        ("09-report-912.png", "STEP 03 · EVALUATION & REPORT", "Scored report",
         "Each submit is scored on six dimensions with feedback and a reply; the session ends in a full report."),
        ("03-dashboard-912.png", "STEP 04 · DASHBOARD", "Dashboard",
         "Stat cards, performance trend, recommended practice and recent interviews — from real stored data."),
        ("06-performance-912.png", "STEP 05 · ANALYTICS", "Performance",
         "A hand-built SVG radar of six dimensions, weakest / strongest topics and the score trend."),
    ]
    for i, (shot, step, title, desc) in enumerate(cards):
        x = 0.55 + i * 2.48
        y, w, h = 1.46, 2.31, 4.5
        box(s, x, y, w, h, fill=WHITE, line=LINE)
        browser(s, shot, x + 0.1, y + 0.1, w - 0.2, 2.1, bar=0.2, path_hint="")
        c = tag(s, x + 0.1, y + 2.32, step, fill=INDIGO_L, color=INDIGO, size=7.4, h=0.24)
        tf = txt(s, x + 0.1, y + 2.66, w - 0.2, 0.28)
        P(tf, title, size=13.2, bold=True, color=INK)
        tf = txt(s, x + 0.1, y + 3.0, w - 0.2, 1.8)
        P(tf, desc, size=10, color=BODY, ls=1.18)
    band = box(s, 0.55, 6.18, 12.23, 0.4, fill=SUBTLE, line=LINE, radius=0.5)
    from deck_kit import shape_text
    shape_text(band, [("One design system across all five:  ", {"bold": True, "color": INK, "size": 9}),
                      ("white canvas · zinc ink · indigo accent · hand-built SVG charts · zero chart libraries",
                       {"color": MUTED, "size": 9})])
    notes(s, "This is the product tour in five screens: setup, live interview, the scored report, "
             "the dashboard and the performance page. All screenshots come from the running app "
             "after the light redesign.")


ALL = [s01_title, s02_agenda, s03_problem, s04_what, s05_solution, s06_screens]
