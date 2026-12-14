from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.models import InterviewSession, Question

JOB_ROLE_TOPICS: dict[str, list[str]] = {
    "python": [
        "fundamentals",
        "oop",
        "data_structures",
        "algorithms",
        "sql",
        "apis",
        "problem_solving",
    ],
    "frontend": ["javascript", "react", "html_css", "performance", "accessibility"],
    "backend": ["api_design", "databases", "authentication", "performance", "error_handling"],
    "fullstack": ["frontend", "backend", "databases", "api_design", "deployment"],
    "data_analyst": ["sql", "statistics", "excel", "visualization", "business_metrics"],
    "data_scientist": [
        "statistics",
        "python",
        "machine_learning",
        "data_cleaning",
        "experimentation",
    ],
    "ml_engineer": ["machine_learning", "model_deployment", "data_pipelines", "python", "monitoring"],
}

# Default target when no explicit difficulty is passed (adaptive sessions pass their own).
DIFFICULTY_MAP: dict[str, str] = {
    "easy": "easy",
    "medium": "medium",
    "hard": "hard",
    "adaptive": "medium",
}

# Which question interview_types a session type may draw from.
INTERVIEW_TYPE_QUESTION_TYPES: dict[str, set[str]] = {
    "technical": {"technical"},
    "coding": {"coding", "technical"},
    "hr": {"hr"},
    "behavioural": {"behavioural"},
    "mixed": {"technical", "coding", "hr", "behavioural"},
}

# Questions answered before the session completes, keyed by duration in minutes.
QUESTION_BUDGETS: dict[int, int] = {10: 5, 20: 8, 30: 10, 45: 15}

_DIFFICULTY_RANK = {"easy": 0, "medium": 1, "hard": 2}


def _difficulty_rank_key(difficulty: str, target: str) -> tuple[int, int]:
    """Target difficulty first, then nearest easier, then nearest harder."""
    rank = _DIFFICULTY_RANK[difficulty]
    target_rank = _DIFFICULTY_RANK[target]
    if rank == target_rank:
        return (0, 0)
    if rank < target_rank:
        return (1, target_rank - rank)
    return (2, rank - target_rank)


def select_next_question(
    db: Session,
    session: InterviewSession,
    asked_question_ids: Sequence[int],
    difficulty: str | None = None,
    preferred_topics: set[str] | None = None,
) -> Question | None:
    """Deterministic pick for the session's role; None once the role's bank is exhausted."""
    target = difficulty or DIFFICULTY_MAP[session.difficulty]
    preferred = preferred_topics or set()
    asked = set(asked_question_ids)
    questions = db.scalars(
        select(Question)
        .where(Question.category.in_([session.job_role, "general"]))
        .where(
            (Question.category == "general")
            | Question.topic.in_(JOB_ROLE_TOPICS[session.job_role])
        )
        .where(
            Question.interview_type.in_(INTERVIEW_TYPE_QUESTION_TYPES[session.interview_type])
        )
        # Generated follow-ups belong to one session and are never part of the bank.
        .where(Question.session_id.is_(None))
    ).all()
    candidates = [question for question in questions if question.question_id not in asked]
    candidates.sort(
        key=lambda question: (
            *_difficulty_rank_key(question.difficulty, target),
            0 if question.topic in preferred else 1,
            question.question_id,
        )
    )
    if not candidates:
        return None

    # Rotate only inside the strongest difficulty bucket, never promote a more
    # distant difficulty to get variety. Same session + same answers stays stable.
    best_key = _difficulty_rank_key(candidates[0].difficulty, target)
    bucket = [
        question
        for question in candidates
        if _difficulty_rank_key(question.difficulty, target) == best_key
    ]
    preferred_bucket = [question for question in bucket if question.topic in preferred]
    pool = preferred_bucket or bucket
    return pool[(session.session_id or 0) % len(pool)]
