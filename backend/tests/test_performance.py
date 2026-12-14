from app.database.models import Evaluation, InterviewSession, Question, Response, utcnow


def _session(db, **overrides) -> InterviewSession:
    values = {
        "job_role": "python",
        "experience_level": "beginner",
        "interview_type": "technical",
        "difficulty": "easy",
        "duration": 10,
        "mode": "text",
        "status": "in_progress",
        "started_at": utcnow(),
    }
    values.update(overrides)
    session = InterviewSession(**values)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def _question(db, topic: str) -> Question:
    question = Question(
        category="python",
        interview_type="technical",
        topic=topic,
        difficulty="easy",
        question_text=f"Question about {topic}?",
        expected_concepts=[],
        evaluation_rubric={},
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


def _answer(db, session, question, score: int | None = None) -> Response:
    response = Response(
        session_id=session.session_id,
        question_id=question.question_id,
        response_text="An answer.",
    )
    db.add(response)
    db.commit()
    db.refresh(response)
    if score is not None:
        db.add(
            Evaluation(
                response_id=response.response_id,
                correctness_score=score,
                understanding_score=score,
                completeness_score=score,
                reasoning_score=score,
                practical_application_score=score,
                communication_score=score,
                correct_concepts=[],
                missing_concepts=[],
                incorrect_claims=[],
                understanding_level="good",
                next_action="next_topic",
                follow_up_question=None,
                feedback="Feedback.",
            )
        )
        db.commit()
    return response


def test_empty_database_returns_zero_totals_and_null_average(client):
    response = client.get("/api/performance")

    assert response.status_code == 200
    body = response.json()
    assert body["totals"] == {
        "sessions": 0,
        "completed": 0,
        "in_progress": 0,
        "answers": 0,
        "evaluated": 0,
    }
    assert body["overall_average"] is None
    assert body["topics"] == []
    assert body["strong_topics"] == []
    assert body["weak_topics"] == []
    assert body["sessions"] == []


def test_answers_without_evaluations_keep_a_null_average(client, db_session):
    session = _session(db_session)
    question = _question(db_session, "python")
    _answer(db_session, session, question)

    body = client.get("/api/performance").json()

    assert body["totals"]["answers"] == 1
    assert body["totals"]["evaluated"] == 0
    assert body["overall_average"] is None
    assert body["topics"] == []
    assert body["sessions"][0]["answered"] == 1
    assert body["sessions"][0]["evaluated"] == 0
    assert body["sessions"][0]["average"] is None


def test_evaluations_from_two_sessions_combine_per_topic(client, db_session):
    first = _session(db_session, status="completed", completed_at=utcnow())
    second = _session(db_session)
    python = _question(db_session, "python")
    sql = _question(db_session, "sql")
    _answer(db_session, first, python, score=4)
    _answer(db_session, first, sql, score=5)
    _answer(db_session, second, python, score=4)
    _answer(db_session, second, sql, score=5)

    body = client.get("/api/performance").json()

    assert body["totals"] == {
        "sessions": 2,
        "completed": 1,
        "in_progress": 1,
        "answers": 4,
        "evaluated": 4,
    }
    assert body["overall_average"] == 4.5
    assert body["topics"] == [
        {"topic": "python", "answers": 2, "avg": 4.0},
        {"topic": "sql", "answers": 2, "avg": 5.0},
    ]
    assert body["strong_topics"] == []
    # Ascending by average: the lowest (weakest) topic comes first.
    assert body["weak_topics"] == ["python", "sql"]
    assert body["topics"][0]["avg"] < body["topics"][1]["avg"]

    # Newest first; the completed session uses completed_at for its date.
    assert [row["session_id"] for row in body["sessions"]] == [
        second.session_id,
        first.session_id,
    ]
    for row in body["sessions"]:
        assert row["answered"] == 2
        assert row["evaluated"] == 2
        assert row["planned"] == 5
        assert row["average"] == 4.5
        assert row["date"].endswith("Z")


def test_session_shape_has_every_documented_key(client, db_session):
    session = _session(db_session)

    body = client.get("/api/performance").json()

    assert set(body) == {
        "totals",
        "overall_average",
        "topics",
        "strong_topics",
        "weak_topics",
        "sessions",
    }
    assert set(body["sessions"][0]) == {
        "session_id",
        "interview_type",
        "difficulty",
        "status",
        "date",
        "answered",
        "planned",
        "evaluated",
        "average",
    }
    assert body["sessions"][0]["session_id"] == session.session_id
