"""Read-only aggregate across every interview session. No writes, no LLM."""

from collections.abc import Sequence
from datetime import timezone

from app.database.models import Evaluation, InterviewSession
from app.engine.question_engine import QUESTION_BUDGETS
from app.schemas.performance import (
    PerformanceRead,
    PerformanceSession,
    PerformanceTopic,
    PerformanceTotals,
)
from app.services.report_service import (
    REVISION_THRESHOLD,
    SCORE_COLUMNS,
    STRONG_THRESHOLD,
)


def _evaluation_mean(evaluation: Evaluation) -> float:
    return sum(getattr(evaluation, column) for column in SCORE_COLUMNS) / len(
        SCORE_COLUMNS
    )


def _mean(values: Sequence[float]) -> float:
    return round(sum(values) / len(values), 1)


def _iso(value) -> str | None:
    if value is None:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def build_performance(
    sessions: Sequence[InterviewSession],
    rows: Sequence[tuple[InterviewSession, str | None, Evaluation | None]],
) -> PerformanceRead:
    rows_by_session: dict[int, list[tuple[str | None, Evaluation | None]]] = {}
    for session, topic, evaluation in rows:
        rows_by_session.setdefault(session.session_id, []).append((topic, evaluation))

    topic_scores: dict[str, list[float]] = {}
    all_scores: list[float] = []
    session_reads: list[PerformanceSession] = []
    answers_total = 0
    evaluated_total = 0

    for session in reversed(sessions):
        answered = [
            (topic, evaluation)
            for topic, evaluation in rows_by_session.get(session.session_id, [])
            if topic is not None
        ]
        means = [
            _evaluation_mean(evaluation)
            for _, evaluation in answered
            if evaluation is not None
        ]
        for topic, evaluation in answered:
            if evaluation is not None:
                topic_scores.setdefault(topic, []).append(_evaluation_mean(evaluation))

        answers_total += len(answered)
        evaluated_total += len(means)
        all_scores.extend(means)
        session_reads.append(
            PerformanceSession(
                session_id=session.session_id,
                interview_type=session.interview_type,
                difficulty=session.difficulty,
                status=session.status,
                date=_iso(session.completed_at or session.started_at),
                answered=len(answered),
                planned=QUESTION_BUDGETS[session.duration],
                evaluated=len(means),
                average=_mean(means) if means else None,
            )
        )

    topics = [
        PerformanceTopic(topic=topic, answers=len(values), avg=_mean(values))
        for topic, values in sorted(topic_scores.items())
    ]

    return PerformanceRead(
        totals=PerformanceTotals(
            sessions=len(sessions),
            completed=sum(1 for session in sessions if session.status == "completed"),
            in_progress=sum(1 for session in sessions if session.status == "in_progress"),
            answers=answers_total,
            evaluated=evaluated_total,
        ),
        overall_average=_mean(all_scores) if all_scores else None,
        topics=topics,
        strong_topics=[topic.topic for topic in topics if topic.avg >= STRONG_THRESHOLD],
        # Ascending so weak_topics[0] is the weakest topic; topics itself stays alphabetical.
        weak_topics=[
            topic.topic
            for topic in sorted(
                (topic for topic in topics if topic.avg <= REVISION_THRESHOLD),
                key=lambda topic: topic.avg,
            )
        ],
        sessions=session_reads,
    )
