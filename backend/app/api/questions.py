from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import current_user_optional
from app.api.interviews import get_session_or_404, require_in_progress
from app.database.db import get_db
from app.database.models import InterviewSession, Question, Response, User, utcnow
from app.engine import adaptive_engine
from app.schemas.question import QuestionPublic

router = APIRouter(prefix="/api/interviews", tags=["questions"])


def asked_question_ids(db: Session, interview: InterviewSession) -> list[int]:
    answered = db.scalars(
        select(Response.question_id).where(Response.session_id == interview.session_id)
    ).all()
    ids = list(answered)
    if interview.current_question_id is not None:
        ids.append(interview.current_question_id)
    return ids


@router.get("/{session_id}/current-question", response_model=QuestionPublic)
def current_question(
    session_id: int,
    db: Session = Depends(get_db),
    user: User | None = Depends(current_user_optional),
):
    interview = get_session_or_404(db, session_id, user)
    require_in_progress(interview)

    if interview.current_question_id is None:
        question = adaptive_engine.next_question(
            db, interview, asked_question_ids(db, interview)
        )
        if question is None:
            # Bank exhausted before the budget: complete and tell the client the session is done.
            interview.status = "completed"
            interview.completed_at = utcnow()
            interview.current_question_id = None
            db.commit()
            raise HTTPException(
                status_code=409,
                detail="Session completed: no questions left for this session",
            )
        interview.current_question_id = question.question_id
        db.commit()
        db.refresh(question)
        return question

    return db.get(Question, interview.current_question_id)
