from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import current_user_optional
from app.api.interviews import get_session_or_404, require_in_progress
from app.database.db import get_db
from app.database.models import Question, Response, User, utcnow
from app.engine.question_engine import QUESTION_BUDGETS
from app.schemas.question import ResponseRead, ResponseSubmit, ResponseSubmitResult

router = APIRouter(prefix="/api/interviews", tags=["responses"])


def _complete(interview) -> None:
    interview.status = "completed"
    interview.completed_at = utcnow()
    interview.current_question_id = None


@router.post("/{session_id}/responses", response_model=ResponseSubmitResult)
def submit_response(
    session_id: int,
    payload: ResponseSubmit,
    db: Session = Depends(get_db),
    user: User | None = Depends(current_user_optional),
):
    interview = get_session_or_404(db, session_id, user)
    require_in_progress(interview)

    if payload.question_id != interview.current_question_id:
        raise HTTPException(
            status_code=409,
            detail="Question is not the current question for this session",
        )

    answer = Response(
        session_id=session_id,
        question_id=payload.question_id,
        response_text=payload.response_text,
    )
    db.add(answer)
    db.flush()

    answered = db.scalar(
        select(func.count())
        .select_from(Response)
        .where(Response.session_id == session_id)
    )
    # Selection happens on the next current-question call, not here.
    interview.current_question_id = None
    if answered >= QUESTION_BUDGETS[interview.duration]:
        _complete(interview)
    db.commit()

    return ResponseSubmitResult(response_id=answer.response_id)


@router.get("/{session_id}/responses", response_model=list[ResponseRead])
def list_responses(
    session_id: int,
    db: Session = Depends(get_db),
    user: User | None = Depends(current_user_optional),
):
    interview = get_session_or_404(db, session_id, user)

    rows = db.execute(
        select(Response, Question.question_text)
        .join(Question, Response.question_id == Question.question_id)
        .where(Response.session_id == session_id)
        .order_by(Response.response_id)
    ).all()
    return [
        ResponseRead(
            response_id=answer.response_id,
            question_id=answer.question_id,
            question_text=question_text,
            response_text=answer.response_text,
            response_transcript=answer.response_transcript,
            created_at=answer.created_at,
        )
        for answer, question_text in rows
    ]
