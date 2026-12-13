VALID = {
    "job_role": "python",
    "experience_level": "beginner",
    "interview_type": "technical",
    "difficulty": "easy",
    "duration": 20,
    "mode": "text",
}


def _started_session(client, **overrides) -> int:
    session = client.post("/api/interviews", json={**VALID, **overrides}).json()
    session_id = session["session_id"]
    client.post(f"/api/interviews/{session_id}/start")
    return session_id


def _current(client, session_id: int) -> dict:
    return client.get(f"/api/interviews/{session_id}/current-question").json()


def _answer(client, session_id: int, question_id: int, text: str = "An answer.") -> dict:
    return client.post(
        f"/api/interviews/{session_id}/responses",
        json={"question_id": question_id, "response_text": text},
    ).json()


def test_current_question_never_exposes_rubric(client):
    session_id = _started_session(client)
    body = _current(client, session_id)

    assert set(body) == {
        "question_id",
        "question_text",
        "topic",
        "difficulty",
        "category",
    }
    assert "expected_concepts" not in body
    assert "evaluation_rubric" not in body


def test_submit_returns_only_response_id(client):
    session_id = _started_session(client)
    current = _current(client, session_id)

    body = _answer(client, session_id, current["question_id"])

    assert set(body) == {"response_id"}


def test_current_question_advances_without_evaluation(client):
    session_id = _started_session(client)
    first = _current(client, session_id)
    _answer(client, session_id, first["question_id"])

    second = _current(client, session_id)

    assert second["question_id"] != first["question_id"]
    assert second["question_text"] != first["question_text"]


def test_submitting_wrong_question_returns_409(client):
    session_id = _started_session(client)
    current = _current(client, session_id)

    response = client.post(
        f"/api/interviews/{session_id}/responses",
        json={"question_id": current["question_id"] + 1000, "response_text": "Answer."},
    )

    assert response.status_code == 409


def test_submitting_before_start_returns_409(client):
    session = client.post("/api/interviews", json=VALID).json()
    response = client.post(
        f"/api/interviews/{session['session_id']}/responses",
        json={"question_id": 1, "response_text": "Answer."},
    )
    assert response.status_code == 409


def test_blank_response_text_returns_422(client):
    session_id = _started_session(client)
    current = _current(client, session_id)
    response = client.post(
        f"/api/interviews/{session_id}/responses",
        json={"question_id": current["question_id"], "response_text": "   "},
    )
    assert response.status_code == 422


def test_questions_are_never_repeated_in_a_session(client):
    session_id = _started_session(client)
    current = _current(client, session_id)
    seen = []

    for _ in range(3):
        seen.append(current["question_id"])
        _answer(client, session_id, current["question_id"])
        current = _current(client, session_id)

    assert len(seen) == len(set(seen))
    assert current is not None


def test_responses_list_includes_question_text(client):
    session_id = _started_session(client)
    current = _current(client, session_id)
    _answer(client, session_id, current["question_id"])

    rows = client.get(f"/api/interviews/{session_id}/responses").json()

    assert len(rows) == 1
    assert rows[0]["question_id"] == current["question_id"]
    assert rows[0]["question_text"] == current["question_text"]


def test_exhausted_bank_completes_session_early(client):
    session_id = _started_session(client, job_role="frontend")  # 5-question bank, 8-question budget
    current = _current(client, session_id)

    for index in range(5):
        _answer(client, session_id, current["question_id"], f"Answer {index + 1}.")
        if index < 4:
            current = _current(client, session_id)

    exhausted = client.get(f"/api/interviews/{session_id}/current-question")
    assert exhausted.status_code == 409
    assert exhausted.json()["detail"] == "Session completed: no questions left for this session"
    session = client.get(f"/api/interviews/{session_id}").json()
    assert session["status"] == "completed"
    assert session["completed_at"] is not None


def test_full_budget_completes_session(client):
    session_id = _started_session(client)  # 20 minutes -> 8 questions
    current = _current(client, session_id)
    seen = []

    for index in range(8):
        seen.append(current["question_id"])
        _answer(client, session_id, current["question_id"], f"Answer {index + 1}.")
        if index < 7:
            current = _current(client, session_id)

    assert len(set(seen)) == 8

    session = client.get(f"/api/interviews/{session_id}").json()
    assert session["status"] == "completed"
    assert session["completed_at"] is not None
    assert client.get(f"/api/interviews/{session_id}/current-question").status_code == 409

    transcript = client.get(f"/api/interviews/{session_id}/responses")
    assert transcript.status_code == 200
    assert len(transcript.json()) == 8


def test_responses_readable_after_end(client, db_session):
    from app.database.models import InterviewSession

    session_id = _started_session(client)
    current = _current(client, session_id)
    _answer(client, session_id, current["question_id"])

    assert client.post(f"/api/interviews/{session_id}/end").status_code == 200

    transcript = client.get(f"/api/interviews/{session_id}/responses")
    assert transcript.status_code == 200
    assert len(transcript.json()) == 1
    assert db_session.get(InterviewSession, session_id).current_question_id is None
