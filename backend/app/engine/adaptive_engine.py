from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database.models import Evaluation, InterviewSession, Question, Response
from app.engine.question_engine import JOB_ROLE_TOPICS, select_next_question

SCORE_COLUMNS = (
    "correctness_score",
    "understanding_score",
    "completeness_score",
    "reasoning_score",
    "practical_application_score",
    "communication_score",
)
FIXED_DIFFICULTIES = {"easy", "medium", "hard"}
WEAK_TOPIC_THRESHOLD = 6.0
TRAILING_PUNCTUATION = ".?!,;:"


def _normalise_question(text: str) -> str:
    return " ".join(text.lower().split()).rstrip(TRAILING_PUNCTUATION)


def _asked_question_texts(db: Session, session: InterviewSession) -> list[str]:
    """Every question this session has already seen: answered or generated."""
    answered = db.scalars(
        select(Question.question_text)
        .join(Response, Response.question_id == Question.question_id)
        .where(Response.session_id == session.session_id)
    ).all()
    generated = db.scalars(
        select(Question.question_text).where(Question.session_id == session.session_id)
    ).all()
    return [*answered, *generated]


def _mean_score(evaluation: Evaluation) -> float:
    scores = [getattr(evaluation, column) for column in SCORE_COLUMNS]
    return sum(scores) / len(scores)


def _session_evaluations(db: Session, session: InterviewSession) -> list[Evaluation]:
    return list(
        db.scalars(
            select(Evaluation)
            .join(Response, Evaluation.response_id == Response.response_id)
            .where(Response.session_id == session.session_id)
            .order_by(Response.response_id)
        ).all()
    )


def topic_profile(db: Session, session: InterviewSession) -> dict[str, dict]:
    """This session's per-topic counts and mean of the six evaluation scores."""
    rows = db.execute(
        select(Question.topic, Evaluation)
        .join(Response, Evaluation.response_id == Response.response_id)
        .join(Question, Response.question_id == Question.question_id)
        .where(Response.session_id == session.session_id)
    ).all()

    scores_by_topic: dict[str, list[float]] = {}
    for topic, evaluation in rows:
        scores_by_topic.setdefault(topic, []).append(_mean_score(evaluation))
    return {
        topic: {"count": len(scores), "avg": sum(scores) / len(scores)}
        for topic, scores in scores_by_topic.items()
    }


def weak_topics(db: Session, session: InterviewSession) -> set[str]:
    return {
        topic
        for topic, stats in topic_profile(db, session).items()
        if stats["avg"] < WEAK_TOPIC_THRESHOLD
    }


def effective_difficulty(db: Session, session: InterviewSession) -> str:
    if session.difficulty in FIXED_DIFFICULTIES:
        return session.difficulty

    scores = [_mean_score(evaluation) for evaluation in _session_evaluations(db, session)]
    # Accumulated evidence: a single answer never moves an adaptive session.
    if len(scores) < 2:
        return "medium"
    average = sum(scores) / len(scores)
    if average >= 8:
        return "hard"
    if average <= 4:
        return "easy"
    return "medium"


def latest_evaluation(db: Session, session: InterviewSession) -> Evaluation | None:
    return db.scalars(
        select(Evaluation)
        .join(Response, Evaluation.response_id == Response.response_id)
        .where(Response.session_id == session.session_id)
        .order_by(Response.response_id.desc())
        .limit(1)
    ).first()


def should_end(latest: Evaluation | None) -> bool:
    return latest is not None and latest.next_action == "end"


def _follow_up_question(
    db: Session, session: InterviewSession, reply_topic: str | None = None
) -> Question | None:
    latest = latest_evaluation(db, session)
    # Every non-end turn now carries the interviewer's next question.
    if latest is None or latest.next_action == "end":
        return None
    text = (latest.follow_up_question or "").strip()
    if not text:
        return None

    newest_response_id = db.scalar(
        select(func.max(Response.response_id)).where(
            Response.session_id == session.session_id
        )
    )
    # An older verdict must not ask the same follow-up again after it was answered.
    if latest.response_id != newest_response_id:
        return None

    # A model can repeat an earlier question verbatim; the bank is a better
    # source than replaying something the candidate already answered.
    normalised = _normalise_question(text)
    if any(
        _normalise_question(asked) == normalised
        for asked in _asked_question_texts(db, session)
    ):
        return None

    answered = db.get(Response, latest.response_id)
    answered_question = db.get(Question, answered.question_id) if answered else None
    if answered_question is None:
        return None

    # Only a topic the role actually uses is trusted; anything else falls back
    # to the topic of the question that was just answered.
    allowed = {*JOB_ROLE_TOPICS[session.job_role], "general"}
    topic = reply_topic if reply_topic in allowed else answered_question.topic

    follow_up = Question(
        category=session.job_role,
        topic=topic,
        difficulty=effective_difficulty(db, session),
        interview_type=session.interview_type,
        question_text=text,
        expected_concepts=[],
        evaluation_rubric={},
        session_id=session.session_id,
    )
    db.add(follow_up)
    db.flush()
    return follow_up


def next_question(
    db: Session,
    session: InterviewSession,
    asked_question_ids: list[int],
    reply_topic: str | None = None,
) -> Question | None:
    follow_up = _follow_up_question(db, session, reply_topic)
    if follow_up is not None:
        return follow_up
    return select_next_question(
        db,
        session,
        asked_question_ids,
        difficulty=effective_difficulty(db, session),
        preferred_topics=weak_topics(db, session),
    )
