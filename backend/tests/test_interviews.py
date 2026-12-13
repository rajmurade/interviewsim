VALID = {
    "job_role": "python",
    "experience_level": "beginner",
    "interview_type": "technical",
    "difficulty": "easy",
    "duration": 20,
    "mode": "text",
}


def _create(client, **overrides):
    return client.post("/api/interviews", json={**VALID, **overrides})


def test_create_session_persists(client):
    response = _create(client)
    assert response.status_code == 201
    body = response.json()
    assert body["session_id"] == 1
    assert body["status"] == "created"
    assert body["started_at"] is None

    fetched = client.get(f"/api/interviews/{body['session_id']}")
    assert fetched.status_code == 200
    assert fetched.json() == body

    listed = client.get("/api/interviews").json()
    assert [item["session_id"] for item in listed] == [body["session_id"]]


def test_list_sessions_newest_first(client):
    first = _create(client).json()["session_id"]
    second = _create(client, job_role="frontend").json()["session_id"]
    ids = [item["session_id"] for item in client.get("/api/interviews").json()]
    assert ids == [second, first]


def test_invalid_difficulty_returns_422(client):
    assert _create(client, difficulty="impossible").status_code == 422


def test_cannot_start_session_twice(client):
    session_id = _create(client).json()["session_id"]

    started = client.post(f"/api/interviews/{session_id}/start")
    assert started.status_code == 200
    assert started.json()["status"] == "in_progress"
    assert started.json()["started_at"] is not None

    restarted = client.post(f"/api/interviews/{session_id}/start")
    assert restarted.status_code == 409


def test_cannot_end_session_that_never_started(client):
    session_id = _create(client).json()["session_id"]
    assert client.post(f"/api/interviews/{session_id}/end").status_code == 409


def test_get_missing_session_returns_404(client):
    assert client.get("/api/interviews/999").status_code == 404
