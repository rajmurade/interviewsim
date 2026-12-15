from sqlalchemy import select

from app.database.models import Evaluation, InterviewSession, Question, Response, utcnow
from app.main import app
from app.services.llm_service import get_llm

VALID = {
    "job_role": "python",
    "experience_level": "beginner",
    "interview_type": "technical",
    "difficulty": "easy",
    "duration": 20,
    "mode": "text",
}

END_OUTPUT = {
    "scores": {
        "correctness": 8,
        "understanding": 8,
        "completeness": 8,
        "reasoning": 8,
        "practical_application": 8,
        "communication": 8,
    },
    "correct_concepts": ["lists are mutable"],
    "missing_concepts": [],
    "incorrect_claims": [],
    "understanding_level": "strong",
    "next_action": "end",
    "interviewer_reply": "That's a clear answer.",
    "follow_up_question": None,
    "topic": "fundamentals",
    "feedback": "Correct distinction.",
}


class FakeLLM:
    def __init__(self, payload):
        self.payload = payload

    def complete_json(self, system: str, user: str) -> dict:
        return self.payload


def _started(client, **overrides) -> int:
    session = client.post("/api/interviews", json={**VALID, **overrides}).json()
    session_id = session["session_id"]
    client.post(f"/api/interviews/{session_id}/start")
    return session_id


def _add_evaluated_answer(db, session, question, score, feedback, missing):
    answer = Response(
        session_id=session.session_id,
        question_id=question.question_id,
        response_text=f"Answer about {question.topic}.",
    )
    db.add(answer)
    db.commit()
    db.refresh(answer)

    evaluation = Evaluation(
        response_id=answer.response_id,
        correctness_score=score,
        understanding_score=score,
        completeness_score=score,
        reasoning_score=score,
        practical_application_score=score,
        communication_score=score,
        correct_concepts=[],
        missing_concepts=missing,
        incorrect_claims=[],
        understanding_level="good",
        next_action="next_topic",
        follow_up_question=None,
        feedback=feedback,
    )
    db.add(evaluation)
    db.commit()
    db.refresh(evaluation)


def test_report_for_created_session_with_no_answers(client):
    session = client.post("/api/interviews", json=VALID).json()

    response = client.get(f"/api/interviews/{session['session_id']}/report")

    assert response.status_code == 200
    body = response.json()
    assert body["overall"]["total_score"] == 0.0
    assert body["overall"]["questions_answered"] == 0
    assert body["overall"]["questions_evaluated"] == 0
    assert body["overall"]["questions_planned"] == 8
    assert body["overall"]["completed"] is False
    assert body["overall"]["summary"] == "No answers have been evaluated yet."
    assert body["technical"] == {
        "correctness": 0.0,
        "conceptual_understanding": 0.0,
        "problem_solving": 0.0,
    }
    assert body["communication"] == {"communication": 0.0}
    assert body["topic_analysis"] == {
        "details": [],
        "strong": [],
        "needs_revision": [],
    }
    assert body["answer_level"] == []
    assert any("8 more planned" in line for line in body["recommended_practice"])
    assert "not a prediction of hiring success" in body["disclaimer"]


def test_report_with_unevaluated_answer_uses_zeros(client):
    session_id = _started(client)
    current = client.get(f"/api/interviews/{session_id}/current-question").json()
    client.post(
        f"/api/interviews/{session_id}/responses",
        json={"question_id": current["question_id"], "response_text": "An answer."},
    )

    body = client.get(f"/api/interviews/{session_id}/report").json()

    assert body["overall"]["questions_answered"] == 1
    assert body["overall"]["questions_evaluated"] == 0
    assert body["overall"]["completed"] is False
    assert body["overall"]["total_score"] == 0.0
    assert body["overall"]["summary"] == "No answers have been evaluated yet."
    assert body["answer_level"] == [
        {
            "question_text": current["question_text"],
            "response_text": "An answer.",
            "feedback": None,
            "missing_concepts": [],
            "next_action": None,
            "scores": None,
        }
    ]
    assert body["technical"]["correctness"] == 0.0


def test_completed_report_aggregates_scores_and_topics(client, db_session):
    session = InterviewSession(
        job_role="python",
        experience_level="beginner",
        interview_type="technical",
        difficulty="easy",
        duration=20,
        mode="text",
        status="completed",
        completed_at=utcnow(),
    )
    db_session.add(session)
    db_session.commit()
    db_session.refresh(session)

    fundamentals = db_session.scalars(
        select(Question).where(
            Question.category == "python",
            Question.topic == "fundamentals",
            Question.difficulty == "easy",
        )
    ).first()
    oop = db_session.scalars(
        select(Question).where(
            Question.category == "python",
            Question.topic == "oop",
            Question.difficulty == "easy",
        )
    ).first()
    _add_evaluated_answer(db_session, session, fundamentals, 9, "Good.", [])
    _add_evaluated_answer(
        db_session, session, oop, 4, "Weak.", ["inheritance", "polymorphism", "inheritance"]
    )

    body = client.get(f"/api/interviews/{session.session_id}/report").json()

    assert body["overall"]["total_score"] == 6.5
    assert body["overall"]["questions_answered"] == 2
    assert body["overall"]["questions_evaluated"] == 2
    assert body["overall"]["completed"] is True
    assert body["technical"] == {
        "correctness": 6.5,
        "conceptual_understanding": 6.5,
        "problem_solving": 6.5,
    }
    assert body["communication"] == {"communication": 6.5}
    assert body["topic_analysis"] == {
        "details": [
            {"topic": "fundamentals", "answers": 1, "avg": 9.0},
            {"topic": "oop", "answers": 1, "avg": 4.0},
        ],
        "strong": ["fundamentals"],
        "needs_revision": ["oop"],
    }
    assert [item["question_text"] for item in body["answer_level"]] == [
        fundamentals.question_text,
        oop.question_text,
    ]
    assert body["answer_level"][1]["feedback"] == "Weak."
    assert body["answer_level"][1]["missing_concepts"] == [
        "inheritance",
        "polymorphism",
        "inheritance",
    ]
    assert body["answer_level"][0]["scores"] == {
        "correctness": 9,
        "understanding": 9,
        "completeness": 9,
        "reasoning": 9,
        "practical_application": 9,
        "communication": 9,
    }
    assert body["answer_level"][1]["scores"]["correctness"] == 4
    assert any(
        "oop" in line and "inheritance" in line
        for line in body["recommended_practice"]
    )
    assert not any("more planned" in line for line in body["recommended_practice"])


def test_report_for_unknown_session_returns_404(client):
    assert client.get("/api/interviews/9999/report").status_code == 404


def test_report_works_after_next_action_end(client):
    app.dependency_overrides[get_llm] = lambda: FakeLLM(END_OUTPUT)
    session_id = _started(client)
    current = client.get(f"/api/interviews/{session_id}/current-question").json()
    submitted = client.post(
        f"/api/interviews/{session_id}/responses",
        json={"question_id": current["question_id"], "response_text": "An answer."},
    ).json()
    assert (
        client.post(f"/api/responses/{submitted['response_id']}/evaluate").status_code
        == 201
    )

    response = client.get(f"/api/interviews/{session_id}/report")

    assert response.status_code == 200
    body = response.json()
    assert body["overall"]["completed"] is True
    assert body["overall"]["total_score"] == 8.0
    assert body["overall"]["questions_evaluated"] == 1
    assert body["answer_level"][0]["next_action"] == "end"
    assert not any("more planned" in line for line in body["recommended_practice"])
