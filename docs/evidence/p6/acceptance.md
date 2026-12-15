# P6 acceptance evidence

## Live flow

Captured against local Vite (`http://localhost:5173`) and FastAPI (`http://localhost:8000`) with a real LLM call and the local SQLite DB. Session **24** (`python`, intermediate, technical, adaptive, voice, 10 min).

The capture harness stubs the browser SpeechRecognition and speechSynthesis APIs because headless Chrome has no microphone or audio output. The app's real voice path ran: final mic transcript populated the answer -> submit -> POST evaluation -> one combined reply + question utterance (`reply first`) -> SPEAKING caption with muted reply above the next question -> speech end -> mic auto-reopened (`Listening`, mic start #2).

1. Spoken answer transcribed into the answer box (`Question 1 / 5`, `LISTENING`): [01-spoken-answer.png](01-spoken-answer.png)
2. Spoken reply + generated next question in the caption bubble (`SPEAKING`, reply muted above the question, `Question 2 / 5`): [02-reply-and-question.png](02-reply-and-question.png)
3. Speech ended and the mic auto-reopened for the next answer (`LISTENING`, mic start #2): [03-auto-listen.png](03-auto-listen.png)

## Raw evaluation JSON — response 70, session 24

```json
{
  "evaluation_id": 29,
  "response_id": 70,
  "correctness_score": 10,
  "understanding_score": 10,
  "completeness_score": 10,
  "reasoning_score": 10,
  "practical_application_score": 9,
  "communication_score": 10,
  "correct_concepts": [
    "Reference counting frees objects when the count reaches zero",
    "A cycle collector handles reference cycles",
    "The gc module can be inspected and tuned"
  ],
  "missing_concepts": [],
  "incorrect_claims": [],
  "understanding_level": "strong",
  "next_action": "next_topic",
  "follow_up_question": "Can you explain how method resolution order works in Python when using multiple inheritance?",
  "feedback": "The candidate provided a comprehensive and accurate answer, hitting all key rubric points including reference counting, cyclic garbage collection, and the gc module.",
  "interviewer_reply": "You clearly understand both reference counting and how Python handles cyclic references. Let's move on to object-oriented programming.",
  "topic": "oop"
}
```

`interviewer_reply` and `topic` are POST-only fields on `EvaluationRead`; GET returns both as `null` because neither is stored in the `evaluations` table.

## Generated `questions` row and next current-question response

```json
{
  "question_id": 72,
  "session_id": 24,
  "topic": "oop",
  "difficulty": "medium",
  "category": "python",
  "interview_type": "technical",
  "question_text": "Can you explain how method resolution order works in Python when using multiple inheritance?"
}
```

`GET /api/interviews/24/current-question`:

```json
{
  "question_id": 72,
  "question_text": "Can you explain how method resolution order works in Python when using multiple inheritance?",
  "topic": "oop",
  "difficulty": "medium",
  "category": "python"
}
```

## Gates

- Backend: `pytest -q` -> `110 passed, 1 warning`
- Frontend: `npm run test` -> `13 files, 70 tests passed`
- Frontend: `npx tsc -b` -> clean
- Frontend: `npm run lint` -> 0 errors, 1 pre-existing warning (`LiveInterview.tsx:306 set-state-in-effect`)
- Frontend: `npm run build` -> succeeded

## Report with generated questions

Completed session **22** used 3 generated questions (ids 65, 66, 67). Its report API returned valid JSON and `/report/22` rendered in the browser, including generated questions 2-4 and topic analysis: [04-report-session-22.png](04-report-session-22.png).
