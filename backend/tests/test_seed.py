from sqlalchemy import func, select

from app.database.models import Question
from app.seed.seed import load_questions, seed_questions


def test_seed_questions_is_idempotent(db_session):
    first = seed_questions(db_session)
    second = seed_questions(db_session)
    total = db_session.scalar(select(func.count()).select_from(Question))

    assert first == len(load_questions())
    assert second == 0
    assert total == len(load_questions())
