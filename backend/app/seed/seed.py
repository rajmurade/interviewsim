import json
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.models import Question

QUESTIONS_FILE = Path(__file__).with_name("questions.json")


def load_questions() -> list[dict]:
    return json.loads(QUESTIONS_FILE.read_text(encoding="utf-8"))


def seed_questions(db: Session) -> int:
    """Insert bank questions whose text is not stored yet; returns how many were added."""
    existing = set(db.scalars(select(Question.question_text)).all())
    added = 0
    for row in load_questions():
        if row["question_text"] in existing:
            continue
        db.add(Question(**row))
        added += 1
    db.commit()
    return added
