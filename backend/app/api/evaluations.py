from fastapi import APIRouter, Depends, HTTPException, Response as FastAPIResponse
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import current_user_optional
from app.api.interviews import get_session_or_404
from app.api.questions import asked_question_ids
from app.database.db import get_db
from app.database.models import Evaluation, Question, Response, User, utcnow
from app.engine import adaptive_engine
from app.engine.evaluation_engine import EvaluationError, evaluate_answer
from app.engine.question_engine import QUESTION_BUDGETS
from app.schemas.evaluation import EvaluationRead
from app.services.llm_service import LLMClient, LLMError, get_llm

router = APIRouter(prefix="/api/responses", tags=["evaluations"])


@router.post("/{response_id}/evaluate", response_model=EvaluationRead, status_code=201)
def evaluate_response(
    response_id: int,
    http_response: FastAPIResponse,
    db: Session = Depends(get_db),
    llm: LLMClient = Depends(get_llm),
    user: User | None = Depends(current_user_optional),
):
    answer = db.get(Response, response_id)
    if answer is None:
        raise HTTPException(status_code=404, detail="Response not found")

    # Resolve Response -> session through the single ownership choke point.
    interview = get_session_or_404(db, answer.session_id, user)

    existing = db.scalar(
        select(Evaluation).where(Evaluation.response_id == response_id)
    )
    if existing is not None:
        http_response.status_code = 200
        return existing

    question = db.get(Question, answer.question_id)
    if question is None:
        raise HTTPException(status_code=404, detail="Question or session not found")

    # Last three turns give the model the conversation it is continuing.
    previous = db.execute(
        select(
            Question.question_text,
            Response.response_text,
            Response.response_transcript,
        )
        .join(Response, Response.question_id == Question.question_id)
        .where(
            Response.session_id == interview.session_id,
            Response.response_id != response_id,
        )
        .order_by(Response.response_id.desc())
        .limit(3)
    ).all()
    history = [
        (asked, said or transcript or "")
        for asked, said, transcript in reversed(previous)
    ]
    answered = db.scalar(
        select(func.count())
        .select_from(Response)
        .where(Response.session_id == interview.session_id)
    )
    remaining = max(0, QUESTION_BUDGETS[interview.duration] - (answered or 0))

    try:
        result = evaluate_answer(
            llm,
            question,
            interview,
            answer.response_text or answer.response_transcript or "",
            history=history,
            remaining=remaining,
        )
    except (LLMError, EvaluationError) as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    evaluation = Evaluation(
        response_id=response_id,
        correctness_score=result.scores.correctness,
        understanding_score=result.scores.understanding,
        completeness_score=result.scores.completeness,
        reasoning_score=result.scores.reasoning,
        practical_application_score=result.scores.practical_application,
        communication_score=result.scores.communication,
        correct_concepts=result.correct_concepts,
        missing_concepts=result.missing_concepts,
        incorrect_claims=result.incorrect_claims,
        understanding_level=result.understanding_level,
        next_action=result.next_action,
        follow_up_question=result.follow_up_question,
        feedback=result.feedback,
    )
    db.add(evaluation)
    try:
        db.commit()
    except IntegrityError:
        # Another request stored this response's evaluation between our select
        # and commit; return the winner instead of a second row or LLM call.
        db.rollback()
        existing = db.scalar(
            select(Evaluation).where(Evaluation.response_id == response_id)
        )
        if existing is None:
            raise
        http_response.status_code = 200
        return existing
    db.refresh(evaluation)

    # The response body stays EvaluationRead; refetch the session to see completion.
    if adaptive_engine.should_end(evaluation):
        if interview.status != "completed":
            interview.status = "completed"
            interview.completed_at = utcnow()
        interview.current_question_id = None
        db.commit()
    elif interview.status == "in_progress" and interview.current_question_id is None:
        # Pick the next question here so the model's topic survives to the row;
        # the topic is not stored on the evaluation.
        newest = db.scalar(
            select(func.max(Response.response_id)).where(
                Response.session_id == interview.session_id
            )
        )
        if newest == response_id:
            next_up = adaptive_engine.next_question(
                db,
                interview,
                asked_question_ids(db, interview),
                reply_topic=result.topic,
            )
            if next_up is None:
                interview.status = "completed"
                interview.completed_at = utcnow()
                interview.current_question_id = None
            else:
                interview.current_question_id = next_up.question_id
            db.commit()

    read = EvaluationRead.model_validate(evaluation)
    return read.model_copy(
        update={"interviewer_reply": result.interviewer_reply, "topic": result.topic}
    )


@router.get("/{response_id}/evaluation", response_model=EvaluationRead)
def get_evaluation(
    response_id: int,
    db: Session = Depends(get_db),
    user: User | None = Depends(current_user_optional),
):
    answer = db.get(Response, response_id)
    if answer is None:
        raise HTTPException(status_code=404, detail="Response not found")

    get_session_or_404(db, answer.session_id, user)

    evaluation = db.scalar(
        select(Evaluation).where(Evaluation.response_id == response_id)
    )
    if evaluation is None:
        raise HTTPException(status_code=404, detail="Evaluation not found")
    return evaluation
