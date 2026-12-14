import jwt
from datetime import datetime, timedelta, timezone

from app.core.config import settings
from app.core.security import create_access_token, hash_password
from app.database.models import Evaluation, InterviewSession, Question, Response, utcnow
from app.main import app
from app.services.llm_service import get_llm

VALID_SESSION = {
    "job_role": "python",
    "experience_level": "beginner",
    "interview_type": "technical",
    "difficulty": "easy",
    "duration": 10,
    "mode": "text",
}

PASSWORD = "correct-horse"


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _keys(value):
    if isinstance(value, dict):
        for key, item in value.items():
            yield key
            yield from _keys(item)
    elif isinstance(value, list):
        for item in value:
            yield from _keys(item)


def _register(client, email: str, name: str = "Ada Lovelace"):
    return client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": PASSWORD},
    )


def _account(client, email: str, name: str = "Ada Lovelace") -> tuple[dict, str]:
    created = _register(client, email, name)
    assert created.status_code == 201, created.text
    token = client.post(
        "/api/auth/login", json={"email": email, "password": PASSWORD}
    ).json()["access_token"]
    return created.json(), token


def _db_user(db, email: str):
    from app.database.models import User

    user = User(name=email.split("@")[0], email=email, password_hash=hash_password(PASSWORD))
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def _scored_session(db, *, user_id: int | None, topic: str, score: int) -> int:
    session = InterviewSession(
        **VALID_SESSION,
        user_id=user_id,
        status="completed",
        started_at=utcnow(),
        completed_at=utcnow(),
    )
    question = Question(
        category="python",
        interview_type="technical",
        topic=topic,
        difficulty="easy",
        question_text=f"Question about {topic}?",
        expected_concepts=[],
        evaluation_rubric={},
    )
    db.add_all([session, question])
    db.commit()
    db.refresh(session)
    db.refresh(question)
    answer = Response(
        session_id=session.session_id,
        question_id=question.question_id,
        response_text="An answer.",
    )
    db.add(answer)
    db.commit()
    db.refresh(answer)
    db.add(
        Evaluation(
            response_id=answer.response_id,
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
    return session.session_id


# --------------------------------------------------------------------- register


def test_register_returns_user_without_password_hash(client):
    response = _register(client, "  Ada@Example.com ")

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "ada@example.com"
    assert body["name"] == "Ada Lovelace"
    assert body["user_id"] > 0
    assert body["created_at"]
    assert "password_hash" not in body
    assert "password" not in body


def test_register_duplicate_email_is_409(client):
    assert _register(client, "ada@example.com").status_code == 201

    again = _register(client, " ADA@Example.com ")

    assert again.status_code == 409
    assert again.json()["detail"] == "An account with this email already exists."


def test_register_validates_password_and_email(client):
    short = client.post(
        "/api/auth/register",
        json={"name": "Ada", "email": "ada@example.com", "password": "short"},
    )
    no_at = client.post(
        "/api/auth/register",
        json={"name": "Ada", "email": "ada.example.com", "password": PASSWORD},
    )
    no_dot = client.post(
        "/api/auth/register",
        json={"name": "Ada", "email": "ada@example", "password": PASSWORD},
    )
    blank_name = client.post(
        "/api/auth/register",
        json={"name": "   ", "email": "blank@example.com", "password": PASSWORD},
    )

    assert short.status_code == 422
    assert no_at.status_code == 422
    assert no_dot.status_code == 422
    assert blank_name.status_code == 422


# ------------------------------------------------------------------------ login


def test_auth_responses_never_expose_password_fields(client):
    registered = _register(client, "ada@example.com")
    login = client.post(
        "/api/auth/login", json={"email": "ada@example.com", "password": PASSWORD}
    )
    me = client.get(
        "/api/users/me", headers=_auth(login.json()["access_token"])
    )

    assert registered.status_code == 201
    assert login.status_code == 200
    assert me.status_code == 200
    for response in (registered, login, me):
        keys = set(_keys(response.json()))
        assert "password" not in keys
        assert "password_hash" not in keys


def test_login_returns_token_for_the_user(client):
    user, token = _account(client, "ada@example.com")

    payload = jwt.decode(token, settings.AUTH_SECRET, algorithms=["HS256"])
    assert payload["sub"] == str(user["user_id"])
    assert payload["exp"] > payload["iat"]


def test_login_wrong_password_and_unknown_email_are_identical(client):
    _account(client, "ada@example.com")

    wrong = client.post(
        "/api/auth/login", json={"email": "ada@example.com", "password": "wrong-password"}
    )
    unknown = client.post(
        "/api/auth/login", json={"email": "nobody@example.com", "password": PASSWORD}
    )

    assert wrong.status_code == 401
    assert unknown.status_code == 401
    assert wrong.json()["detail"] == "Invalid email or password"
    assert unknown.json() == wrong.json()


# --------------------------------------------------------------------- users/me


def test_me_requires_a_valid_token(client):
    _, token = _account(client, "ada@example.com")
    expired = jwt.encode(
        {
            "sub": "1",
            "iat": datetime.now(timezone.utc) - timedelta(hours=2),
            "exp": datetime.now(timezone.utc) - timedelta(hours=1),
        },
        settings.AUTH_SECRET,
        algorithm="HS256",
    )

    missing = client.get("/api/users/me")
    garbage = client.get("/api/users/me", headers=_auth("not-a-token"))
    expired_response = client.get("/api/users/me", headers=_auth(expired))
    unknown = client.get("/api/users/me", headers=_auth(create_access_token(999999)))
    valid = client.get("/api/users/me", headers=_auth(token))

    assert missing.status_code == 401
    assert missing.json()["detail"] == "Authentication required"
    for response in (garbage, expired_response, unknown):
        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid or expired token"
    assert valid.status_code == 200
    assert valid.json()["email"] == "ada@example.com"
    assert "password_hash" not in valid.json()


# ------------------------------------------------------------ create and listing


def test_create_sets_owner_only_when_signed_in(client):
    user, token = _account(client, "ada@example.com")

    owned = client.post("/api/interviews", json=VALID_SESSION, headers=_auth(token))
    anonymous = client.post("/api/interviews", json=VALID_SESSION)

    assert owned.status_code == 201
    assert owned.json()["user_id"] == user["user_id"]
    assert anonymous.status_code == 201
    assert anonymous.json()["user_id"] is None


def test_lists_are_scoped_per_identity(client):
    a, a_token = _account(client, "a@example.com", "A")
    b, b_token = _account(client, "b@example.com", "B")
    a_session = client.post(
        "/api/interviews", json=VALID_SESSION, headers=_auth(a_token)
    ).json()
    b_session = client.post(
        "/api/interviews", json=VALID_SESSION, headers=_auth(b_token)
    ).json()
    anon_session = client.post("/api/interviews", json=VALID_SESSION).json()

    a_ids = [row["session_id"] for row in client.get("/api/interviews", headers=_auth(a_token)).json()]
    b_ids = [row["session_id"] for row in client.get("/api/interviews", headers=_auth(b_token)).json()]
    anon_ids = [row["session_id"] for row in client.get("/api/interviews").json()]

    assert a_ids == [a_session["session_id"]]
    assert b_ids == [b_session["session_id"]]
    assert anon_ids == [anon_session["session_id"]]
    assert b_session["session_id"] not in a_ids
    assert anon_session["session_id"] not in a_ids
    assert a_session["session_id"] not in anon_ids
    # A signed-in caller cannot reach the anonymous session by id either.
    assert (
        client.get(
            f"/api/interviews/{anon_session['session_id']}", headers=_auth(a_token)
        ).status_code
        == 404
    )
    # Sanity: the account ids differ, so the filter above is not a coincidence.
    assert a["user_id"] != b["user_id"]


# ------------------------------------------------------------------- cross-user


def test_another_account_gets_404_for_every_session_route(client):
    _, a_token = _account(client, "a@example.com", "A")
    _, b_token = _account(client, "b@example.com", "B")
    session = client.post(
        "/api/interviews", json=VALID_SESSION, headers=_auth(a_token)
    ).json()
    session_id = session["session_id"]
    client.post(f"/api/interviews/{session_id}/start", headers=_auth(a_token))
    question = client.get(
        f"/api/interviews/{session_id}/current-question", headers=_auth(a_token)
    ).json()
    answer = client.post(
        f"/api/interviews/{session_id}/responses",
        json={"question_id": question["question_id"], "response_text": "An answer."},
        headers=_auth(a_token),
    ).json()

    # The LLM dependency resolves before the handler; stub it so a regression
    # would show up as a non-404 instead of an unrelated 503.
    app.dependency_overrides[get_llm] = lambda: object()

    responses = [
        client.get(f"/api/interviews/{session_id}", headers=_auth(b_token)),
        client.post(f"/api/interviews/{session_id}/start", headers=_auth(b_token)),
        client.post(f"/api/interviews/{session_id}/end", headers=_auth(b_token)),
        client.get(
            f"/api/interviews/{session_id}/current-question", headers=_auth(b_token)
        ),
        client.get(f"/api/interviews/{session_id}/report", headers=_auth(b_token)),
        client.get(f"/api/interviews/{session_id}/responses", headers=_auth(b_token)),
        client.post(
            f"/api/interviews/{session_id}/responses",
            json={"question_id": question["question_id"], "response_text": "An answer."},
            headers=_auth(b_token),
        ),
        client.post(
            f"/api/responses/{answer['response_id']}/evaluate", headers=_auth(b_token)
        ),
        client.get(
            f"/api/responses/{answer['response_id']}/evaluation", headers=_auth(b_token)
        ),
    ]

    for response in responses:
        assert response.status_code == 404
        assert response.json()["detail"] == "Session not found"


# ------------------------------------------------------------------ performance


def test_my_performance_is_scoped_and_requires_auth(client, db_session):
    a = _db_user(db_session, "a@example.com")
    b = _db_user(db_session, "b@example.com")
    a_session = _scored_session(db_session, user_id=a.user_id, topic="sql", score=4)
    _scored_session(db_session, user_id=b.user_id, topic="python", score=9)
    anon_session = _scored_session(db_session, user_id=None, topic="python", score=8)
    a_token = create_access_token(a.user_id)

    anonymous = client.get("/api/users/me/performance")
    mine = client.get("/api/users/me/performance", headers=_auth(a_token))
    shared = client.get("/api/performance")

    assert anonymous.status_code == 401
    assert mine.status_code == 200
    body = mine.json()
    assert body["totals"]["sessions"] == 1
    assert body["totals"]["evaluated"] == 1
    assert [row["session_id"] for row in body["sessions"]] == [a_session]
    assert body["topics"] == [{"topic": "sql", "answers": 1, "avg": 4.0}]

    shared_body = shared.json()
    assert shared_body["totals"]["sessions"] == 1
    assert [row["session_id"] for row in shared_body["sessions"]] == [anon_session]


# ------------------------------------------------------- anonymous mode switch


def test_anonymous_can_be_disabled(client, monkeypatch):
    _, token = _account(client, "ada@example.com")
    monkeypatch.setattr(settings, "ALLOW_ANONYMOUS", False)

    assert client.get("/api/interviews").status_code == 401
    assert client.post("/api/interviews", json=VALID_SESSION).status_code == 401
    assert client.get("/api/users/me/performance").status_code == 401

    assert client.get("/api/interviews", headers=_auth(token)).status_code == 200
    assert (
        client.post("/api/interviews", json=VALID_SESSION, headers=_auth(token)).status_code
        == 201
    )


def test_health_stays_public_with_anonymous_disabled(client, monkeypatch):
    monkeypatch.setattr(settings, "ALLOW_ANONYMOUS", False)

    assert client.get("/health").status_code == 200
