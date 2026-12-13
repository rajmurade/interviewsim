from sqlalchemy import select

from app.database.models import InterviewSession, Question
from app.engine.question_engine import select_next_question
from app.seed.seed import seed_questions


def _session(job_role: str = "python", difficulty: str = "easy") -> InterviewSession:
    return InterviewSession(
        job_role=job_role,
        experience_level="beginner",
        interview_type="technical",
        difficulty=difficulty,
        duration=20,
        mode="text",
        status="in_progress",
    )


def test_selection_respects_role_and_difficulty(db_session):
    seed_questions(db_session)
    question = select_next_question(db_session, _session("python", "easy"), [])
    assert question.category == "python"
    assert question.difficulty == "easy"


def test_selection_respects_other_roles(db_session):
    seed_questions(db_session)
    question = select_next_question(db_session, _session("data_analyst", "easy"), [])
    assert question.category == "data_analyst"


def test_selection_falls_back_to_easier_before_harder(db_session):
    seed_questions(db_session)
    medium_ids = db_session.scalars(
        select(Question.question_id).where(
            Question.category == "python", Question.difficulty == "medium"
        )
    ).all()

    question = select_next_question(db_session, _session("python", "medium"), medium_ids)

    assert question.difficulty == "easy"


def test_adaptive_uses_medium_until_adaptive_engine_exists(db_session):
    seed_questions(db_session)
    question = select_next_question(db_session, _session("python", "adaptive"), [])
    assert question.difficulty == "medium"


def test_returns_none_when_bank_is_exhausted(db_session):
    seed_questions(db_session)
    every_python_id = db_session.scalars(
        select(Question.question_id).where(Question.category == "python")
    ).all()
    assert select_next_question(db_session, _session("python"), every_python_id) is None
