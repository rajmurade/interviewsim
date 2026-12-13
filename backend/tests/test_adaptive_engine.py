from sqlalchemy import select

from app.database.models import Evaluation, InterviewSession, Question, Response
from app.engine.adaptive_engine import (
    effective_difficulty,
    latest_evaluation,
    next_question,
    should_end,
    topic_profile,
)
from app.engine.question_engine import select_next_question
from app.seed.seed import seed_questions

SCORE_COLUMNS = (
    "correctness_score",
    "understanding_score",
    "completeness_score",
    "reasoning_score",
    "practical_application_score",
    "communication_score",
)


def _session(db, difficulty: str = "adaptive") -> InterviewSession:
    session = InterviewSession(
        job_role="python",
        experience_level="beginner",
        interview_type="technical",
        difficulty=difficulty,
        duration=20,
        mode="text",
        status="in_progress",
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def _bank_question(db, topic: str = "fundamentals") -> Question:
    return db.scalars(
        select(Question).where(
            Question.category == "python",
            Question.topic == topic,
            Question.session_id.is_(None),
        )
    ).first()


def _evaluate(
    db,
    session: InterviewSession,
    question: Question,
    score: int,
    *,
    next_action: str = "next_topic",
) -> Evaluation:
    answer = Response(
        session_id=session.session_id,
        question_id=question.question_id,
        response_text="An answer.",
    )
    db.add(answer)
    db.commit()
    db.refresh(answer)

    evaluation = Evaluation(
        response_id=answer.response_id,
        **{column: score for column in SCORE_COLUMNS},
        correct_concepts=[],
        missing_concepts=[],
        incorrect_claims=[],
        understanding_level="good",
        next_action=next_action,
        follow_up_question=None,
        feedback="Feedback.",
    )
    db.add(evaluation)
    db.commit()
    db.refresh(evaluation)
    return evaluation


def test_one_evaluation_never_changes_adaptive_difficulty(db_session):
    seed_questions(db_session)
    session = _session(db_session)
    question = _bank_question(db_session)

    _evaluate(db_session, session, question, 10)

    assert effective_difficulty(db_session, session) == "medium"


def test_two_strong_evaluations_make_adaptive_hard(db_session):
    seed_questions(db_session)
    session = _session(db_session)
    first = _bank_question(db_session)
    _evaluate(db_session, session, first, 10)
    second = select_next_question(db_session, session, [first.question_id])
    _evaluate(db_session, session, second, 10)

    assert effective_difficulty(db_session, session) == "hard"


def test_two_weak_evaluations_make_adaptive_easy(db_session):
    seed_questions(db_session)
    session = _session(db_session)
    first = _bank_question(db_session)
    _evaluate(db_session, session, first, 0)
    second = select_next_question(db_session, session, [first.question_id])
    _evaluate(db_session, session, second, 0)

    assert effective_difficulty(db_session, session) == "easy"


def test_fixed_hard_session_ignores_weak_scores(db_session):
    seed_questions(db_session)
    session = _session(db_session, difficulty="hard")
    first = _bank_question(db_session)
    _evaluate(db_session, session, first, 0)

    assert effective_difficulty(db_session, session) == "hard"


def test_topic_profile_averages_six_scores_per_topic(db_session):
    seed_questions(db_session)
    session = _session(db_session)
    question = _bank_question(db_session)
    _evaluate(db_session, session, question, 10)
    _evaluate(db_session, session, question, 4)

    assert topic_profile(db_session, session) == {
        question.topic: {"count": 2, "avg": 7.0}
    }


def test_latest_evaluation_and_should_end(db_session):
    seed_questions(db_session)
    session = _session(db_session)
    question = _bank_question(db_session)

    first = _evaluate(db_session, session, question, 5, next_action="follow_up")
    latest = _evaluate(db_session, session, question, 5, next_action="end")

    assert latest_evaluation(db_session, session).evaluation_id == latest.evaluation_id
    assert should_end(latest) is True
    assert should_end(first) is False
    assert should_end(None) is False


def test_next_question_generates_a_follow_up_for_the_session(db_session):
    seed_questions(db_session)
    session = _session(db_session)
    question = _bank_question(db_session)
    evaluation = _evaluate(
        db_session, session, question, 8, next_action="follow_up"
    )
    evaluation.follow_up_question = "Why does immutability matter?"
    db_session.commit()

    follow_up = next_question(db_session, session, [question.question_id])

    assert follow_up.question_text == "Why does immutability matter?"
    assert follow_up.session_id == session.session_id
    assert follow_up.expected_concepts == []
    assert follow_up.evaluation_rubric == {}
    assert follow_up.topic == question.topic


def test_adaptive_prefers_a_weak_topic_at_the_same_difficulty(db_session):
    seed_questions(db_session)
    session = _session(db_session)
    weak = db_session.scalars(
        select(Question).where(
            Question.category == "python",
            Question.topic == "data_structures",
            Question.difficulty == "medium",
            Question.session_id.is_(None),
        )
    ).first()
    strong = db_session.scalars(
        select(Question).where(
            Question.category == "python",
            Question.topic == "fundamentals",
            Question.difficulty == "medium",
            Question.session_id.is_(None),
        )
    ).one()
    _evaluate(db_session, session, weak, 4)
    _evaluate(db_session, session, strong, 9)

    question = next_question(
        db_session, session, [weak.question_id, strong.question_id]
    )

    assert question.topic == "data_structures"
    assert question.difficulty == "medium"
