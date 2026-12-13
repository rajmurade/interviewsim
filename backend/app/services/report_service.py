"""Aggregate stored answers and evaluations into a report. No LLM, no writes.

Blueprint mapping (3.7): correctness -> correctness, understanding ->
conceptual understanding, reasoning -> problem solving (3.7 has no separate
reasoning row). Completeness and practical application feed only the overall
total. Communication feeds the communication section.
"""

from collections import Counter
from collections.abc import Sequence

from app.database.models import Evaluation, InterviewSession, Question, Response
from app.engine.question_engine import QUESTION_BUDGETS
from app.schemas.report import (
    AnswerLevelRead,
    AnswerScoresRead,
    CommunicationRead,
    OverallRead,
    ReportRead,
    TechnicalRead,
    TopicAnalysisRead,
    TopicDetailRead,
)

SCORE_COLUMNS = (
    "correctness_score",
    "understanding_score",
    "completeness_score",
    "reasoning_score",
    "practical_application_score",
    "communication_score",
)
STRONG_THRESHOLD = 7.5
REVISION_THRESHOLD = 5.0
MAX_MISSING_CONCEPTS = 3
DISCLAIMER = (
    "This report is practice feedback based on this session only, "
    "not a prediction of hiring success."
)


def _mean(values: Sequence[float]) -> float:
    return round(sum(values) / len(values), 1) if values else 0.0


def _evaluation_mean(evaluation: Evaluation) -> float:
    return sum(getattr(evaluation, column) for column in SCORE_COLUMNS) / len(
        SCORE_COLUMNS
    )


def build_report(
    session: InterviewSession,
    rows: Sequence[tuple[Response, Question, Evaluation | None]],
) -> ReportRead:
    planned = QUESTION_BUDGETS[session.duration]
    evaluations = [evaluation for _, _, evaluation in rows if evaluation is not None]
    total_score = _mean([_evaluation_mean(evaluation) for evaluation in evaluations])

    topic_scores: dict[str, list[float]] = {}
    for _, question, evaluation in rows:
        if evaluation is not None:
            topic_scores.setdefault(question.topic, []).append(
                _evaluation_mean(evaluation)
            )
    details = [
        TopicDetailRead(topic=topic, answers=len(values), avg=_mean(values))
        for topic, values in sorted(topic_scores.items())
    ]
    strong = [detail.topic for detail in details if detail.avg >= STRONG_THRESHOLD]
    needs_revision = [
        detail.topic for detail in details if detail.avg <= REVISION_THRESHOLD
    ]

    recommended_practice = []
    for topic in needs_revision:
        missing = Counter(
            concept
            for _, question, evaluation in rows
            if evaluation is not None and question.topic == topic
            for concept in evaluation.missing_concepts
        )
        top = [concept for concept, _ in missing.most_common(MAX_MISSING_CONCEPTS)]
        if top:
            recommended_practice.append(
                f"Revise {topic}: focus on {', '.join(top)}."
            )
        else:
            recommended_practice.append(f"Revise {topic} with more practice questions.")
    remaining = planned - len(rows)
    if remaining > 0 and session.status != "completed":
        recommended_practice.append(
            f"Answer {remaining} more planned question(s) to complete the interview."
        )

    if evaluations:
        summary = (
            f"You answered {len(rows)} of {planned} planned questions with an "
            f"average of {total_score}/10 across {len(evaluations)} evaluated answers."
        )
    else:
        summary = "No answers have been evaluated yet."

    return ReportRead(
        overall=OverallRead(
            total_score=total_score,
            questions_answered=len(rows),
            questions_evaluated=len(evaluations),
            questions_planned=planned,
            completed=session.status == "completed",
            summary=summary,
        ),
        technical=TechnicalRead(
            correctness=_mean([e.correctness_score for e in evaluations]),
            conceptual_understanding=_mean([e.understanding_score for e in evaluations]),
            problem_solving=_mean([e.reasoning_score for e in evaluations]),
        ),
        communication=CommunicationRead(
            communication=_mean([e.communication_score for e in evaluations]),
        ),
        topic_analysis=TopicAnalysisRead(
            details=details, strong=strong, needs_revision=needs_revision
        ),
        answer_level=[
            AnswerLevelRead(
                question_text=question.question_text,
                response_text=response.response_text,
                feedback=evaluation.feedback if evaluation is not None else None,
                missing_concepts=(
                    list(evaluation.missing_concepts) if evaluation is not None else []
                ),
                next_action=evaluation.next_action if evaluation is not None else None,
                scores=(
                    AnswerScoresRead(
                        correctness=evaluation.correctness_score,
                        understanding=evaluation.understanding_score,
                        completeness=evaluation.completeness_score,
                        reasoning=evaluation.reasoning_score,
                        practical_application=evaluation.practical_application_score,
                        communication=evaluation.communication_score,
                    )
                    if evaluation is not None
                    else None
                ),
            )
            for response, question, evaluation in rows
        ],
        recommended_practice=recommended_practice,
        disclaimer=DISCLAIMER,
    )
