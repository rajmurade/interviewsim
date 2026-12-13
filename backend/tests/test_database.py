import pytest
from sqlalchemy.exc import IntegrityError

from app.database.models import Question, Response


def test_sqlite_foreign_keys_are_enforced(db_session):
    question = Question(
        category="python",
        topic="fundamentals",
        difficulty="easy",
        question_text="Foreign key test question?",
        expected_concepts=["anything"],
        evaluation_rubric={"must_mention": ["anything"], "bonus": []},
    )
    db_session.add(question)
    db_session.flush()

    db_session.add(
        Response(
            session_id=9999,  # no such interview session
            question_id=question.question_id,
            response_text="Answer with a dangling session reference.",
        )
    )
    with pytest.raises(IntegrityError):
        db_session.flush()
    db_session.rollback()
