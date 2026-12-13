from app.core.config import settings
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

VALID_OUTPUT = {
    "scores": {
        "correctness": 8,
        "understanding": 7,
        "completeness": 6,
        "reasoning": 8,
        "practical_application": 5,
        "communication": 9,
    },
    "correct_concepts": ["lists are mutable"],
    "missing_concepts": ["tuple immutability"],
    "incorrect_claims": [],
    "understanding_level": "good",
    "next_action": "next_topic",
    "follow_up_question": None,
    "feedback": "Solid answer; add the tuple comparison.",
}


class FakeLLM:
    def __init__(self, *payloads):
        self._payloads = list(payloads)
        self.calls = 0

    def complete_json(self, system: str, user: str) -> dict:
        payload = self._payloads[min(self.calls, len(self._payloads) - 1)]
        self.calls += 1
        return payload


def _answered_response(client) -> int:
    session = client.post("/api/interviews", json=VALID).json()
    session_id = session["session_id"]
    client.post(f"/api/interviews/{session_id}/start")
    current = client.get(f"/api/interviews/{session_id}/current-question").json()
    submitted = client.post(
        f"/api/interviews/{session_id}/responses",
        json={
            "question_id": current["question_id"],
            "response_text": "A list is mutable; a tuple is immutable.",
        },
    ).json()
    return submitted["response_id"]


def _use(fake: FakeLLM) -> None:
    app.dependency_overrides[get_llm] = lambda: fake


def test_valid_evaluation_is_stored(client):
    fake = FakeLLM(VALID_OUTPUT)
    _use(fake)
    response_id = _answered_response(client)

    created = client.post(f"/api/responses/{response_id}/evaluate")
    assert created.status_code == 201

    body = created.json()
    assert body["correctness_score"] == 8
    assert body["understanding_score"] == 7
    assert body["completeness_score"] == 6
    assert body["reasoning_score"] == 8
    assert body["practical_application_score"] == 5
    assert body["communication_score"] == 9
    assert body["correct_concepts"] == ["lists are mutable"]
    assert body["missing_concepts"] == ["tuple immutability"]
    assert body["incorrect_claims"] == []
    assert body["understanding_level"] == "good"
    assert body["next_action"] == "next_topic"
    assert body["follow_up_question"] is None
    assert body["feedback"] == VALID_OUTPUT["feedback"]

    fetched = client.get(f"/api/responses/{response_id}/evaluation")
    assert fetched.status_code == 200
    assert fetched.json() == body
    assert fake.calls == 1


def test_invalid_output_twice_returns_502_and_stores_nothing(client):
    fake = FakeLLM({"scores": {}}, {"scores": {}})
    _use(fake)
    response_id = _answered_response(client)

    response = client.post(f"/api/responses/{response_id}/evaluate")

    assert response.status_code == 502
    assert fake.calls == 2  # initial attempt plus one repair
    assert client.get(f"/api/responses/{response_id}/evaluation").status_code == 404


def test_out_of_range_score_returns_502_and_stores_nothing(client):
    bad = {
        **VALID_OUTPUT,
        "scores": {**VALID_OUTPUT["scores"], "correctness": 11},
    }
    fake = FakeLLM(bad, bad)
    _use(fake)
    response_id = _answered_response(client)

    response = client.post(f"/api/responses/{response_id}/evaluate")

    assert response.status_code == 502
    assert client.get(f"/api/responses/{response_id}/evaluation").status_code == 404


def test_second_evaluate_returns_existing_without_calling_llm(client):
    fake = FakeLLM(VALID_OUTPUT)
    _use(fake)
    response_id = _answered_response(client)

    first = client.post(f"/api/responses/{response_id}/evaluate")
    second = client.post(f"/api/responses/{response_id}/evaluate")

    assert first.status_code == 201
    assert second.status_code == 200
    assert second.json()["evaluation_id"] == first.json()["evaluation_id"]
    assert fake.calls == 1


def test_missing_model_returns_503(client, monkeypatch):
    monkeypatch.setattr(settings, "LLM_MODEL", "")
    monkeypatch.setattr(settings, "LLM_API_KEY", "")
    response_id = _answered_response(client)

    response = client.post(f"/api/responses/{response_id}/evaluate")

    assert response.status_code == 503


def test_answer_longer_than_4000_chars_returns_422(client):
    session = client.post("/api/interviews", json=VALID).json()
    session_id = session["session_id"]
    client.post(f"/api/interviews/{session_id}/start")
    current = client.get(f"/api/interviews/{session_id}/current-question").json()

    response = client.post(
        f"/api/interviews/{session_id}/responses",
        json={"question_id": current["question_id"], "response_text": "x" * 4001},
    )

    assert response.status_code == 422


def test_get_evaluation_before_evaluating_returns_404(client):
    response_id = _answered_response(client)
    assert client.get(f"/api/responses/{response_id}/evaluation").status_code == 404


def test_evaluate_unknown_response_returns_404(client):
    fake = FakeLLM(VALID_OUTPUT)
    _use(fake)

    assert client.post("/api/responses/9999/evaluate").status_code == 404
    assert fake.calls == 0
