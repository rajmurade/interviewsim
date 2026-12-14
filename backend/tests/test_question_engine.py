from sqlalchemy import select

from app.database.models import InterviewSession, Question
from app.engine.question_engine import select_next_question
from app.seed.seed import seed_questions


def _session(
    job_role: str = "python",
    difficulty: str = "easy",
    interview_type: str = "technical",
) -> InterviewSession:
    return InterviewSession(
        job_role=job_role,
        experience_level="beginner",
        interview_type=interview_type,
        difficulty=difficulty,
        duration=20,
        mode="text",
        status="in_progress",
    )


def _walk(db_session, session: InterviewSession, count: int) -> list[Question]:
    asked: list[int] = []
    picked: list[Question] = []
    for _ in range(count):
        question = select_next_question(db_session, session, asked)
        if question is None:
            break
        picked.append(question)
        asked.append(question.question_id)
    return picked


def _persisted(db_session, **kwargs) -> InterviewSession:
    session = _session(**kwargs)
    db_session.add(session)
    db_session.commit()
    db_session.refresh(session)
    return session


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
            Question.category == "python",
            Question.interview_type == "technical",
            Question.difficulty == "medium",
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


def test_hr_session_only_draws_hr_questions(db_session):
    seed_questions(db_session)
    questions = _walk(db_session, _session(interview_type="hr"), 6)

    assert len(questions) == 5
    assert all(question.interview_type == "hr" for question in questions)
    assert all(question.category == "general" for question in questions)


def test_behavioural_session_only_draws_behavioural_questions(db_session):
    seed_questions(db_session)
    questions = _walk(db_session, _session(interview_type="behavioural"), 6)

    assert len(questions) == 5
    assert all(question.interview_type == "behavioural" for question in questions)


def test_mixed_session_draws_from_both_banks(db_session):
    seed_questions(db_session)
    questions = _walk(db_session, _session(interview_type="mixed"), 15)
    types = {question.interview_type for question in questions}

    assert "technical" in types
    assert types & {"hr", "behavioural"}


def test_technical_session_is_unaffected_by_general_rows(db_session):
    seed_questions(db_session)
    questions = _walk(db_session, _session(interview_type="technical"), 8)

    assert len(questions) == 8
    assert all(question.interview_type == "technical" for question in questions)
    assert all(question.category == "python" for question in questions)


def test_preferred_topic_wins_at_the_same_difficulty(db_session):
    seed_questions(db_session)
    question = select_next_question(
        db_session, _session("python", "easy"), [], preferred_topics={"oop"}
    )

    assert question.topic == "oop"
    assert question.difficulty == "easy"


def test_difficulty_still_dominates_topic_preference(db_session):
    seed_questions(db_session)
    easy_oop = db_session.scalars(
        select(Question).where(
            Question.category == "python",
            Question.topic == "oop",
            Question.difficulty == "easy",
            Question.session_id.is_(None),
        )
    ).one()

    question = select_next_question(
        db_session,
        _session("python", "easy"),
        [easy_oop.question_id],
        preferred_topics={"oop"},
    )

    assert question.difficulty == "easy"
    assert question.topic != "oop"


def test_no_preferred_topics_keeps_the_existing_order(db_session):
    seed_questions(db_session)
    baseline = select_next_question(db_session, _session("python", "easy"), [])
    empty_preference = select_next_question(
        db_session, _session("python", "easy"), [], preferred_topics=set()
    )

    assert baseline.question_id == empty_preference.question_id


def test_same_session_gets_the_same_question_for_the_same_answers(db_session):
    seed_questions(db_session)
    session = _persisted(db_session, job_role="python", difficulty="easy")

    first = select_next_question(db_session, session, [])
    again = select_next_question(db_session, session, [])

    assert first.question_id == again.question_id


def test_different_sessions_can_start_with_different_questions(db_session):
    seed_questions(db_session)
    first = _persisted(db_session, job_role="python", difficulty="easy")
    second = _persisted(db_session, job_role="python", difficulty="easy")

    first_question = select_next_question(db_session, first, [])
    second_question = select_next_question(db_session, second, [])

    assert first_question.difficulty == "easy"
    assert second_question.difficulty == "easy"
    assert first_question.question_id != second_question.question_id


def test_rotation_does_not_repeat_a_question_inside_one_session(db_session):
    seed_questions(db_session)
    session = _persisted(db_session, job_role="python", difficulty="easy")
    questions = _walk(db_session, session, 8)

    ids = [question.question_id for question in questions]

    assert len(ids) == len(set(ids)) == 8
