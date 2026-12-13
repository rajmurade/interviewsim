from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.interviews import get_session_or_404, require_in_progress
from app.api.questions import asked_question_ids
from app.database.db import get_db
from app.database.models import Question, Response, utcnow
from app.engine.question_engine import QUESTION_BUDGETS, select_next_question
from app.schemas.question import ResponseRead, ResponseSubmit, ResponseSubmitResult

router = APIRouter(prefix="/api/interviews", tags=["responses"])


def _complete(interview) -> None:
    interview.status = "completed"
    interview.completed_at = utcnow()
    interview.current_question_id = None


@router.post("/{session_id}/responses", response_model=ResponseSubmitResult)
def submit_response(
    session_id: int, payload: ResponseSubmit, db: Session = Depends(get_db)
):
    interview = get_session_or_404(db, session_id)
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
    if answered >= QUESTION_BUDGETS[interview.duration]:
        _complete(interview)
        db.commit()
        return ResponseSubmitResult(response_id=answer.response_id, next_question=None)

    next_question = select_next_question(
        db, interview, asked_question_ids(db, interview)
    )
    if next_question is None:
        _complete(interview)
    else:
        interview.current_question_id = next_question.question_id
    db.commit()

    if next_question is not None:
        db.refresh(next_question)
    return ResponseSubmitResult(response_id=answer.response_id, next_question=next_question)


@router.get("/{session_id}/responses", response_model=list[ResponseRead])
def list_responses(session_id: int, db: Session = Depends(get_db)):
    interview = get_session_or_404(db, session_id)
    require_in_progress(interview)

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
