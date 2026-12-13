from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.database.models import InterviewSession, utcnow
from app.schemas.interview import InterviewSessionCreate, InterviewSessionRead

router = APIRouter(prefix="/api/interviews", tags=["interviews"])


def get_session_or_404(db: Session, session_id: int) -> InterviewSession:
    interview = db.get(InterviewSession, session_id)
    if interview is None:
        raise HTTPException(status_code=404, detail="Session not found")
    return interview


def require_in_progress(interview: InterviewSession) -> None:
    if interview.status != "in_progress":
        raise HTTPException(
            status_code=409,
            detail=f"Session is not in progress (status '{interview.status}')",
        )


@router.post("", status_code=201, response_model=InterviewSessionRead)
def create_session(payload: InterviewSessionCreate, db: Session = Depends(get_db)):
    interview = InterviewSession(**payload.model_dump())
    db.add(interview)
    db.commit()
    db.refresh(interview)
    return interview


@router.get("", response_model=list[InterviewSessionRead])
def list_sessions(db: Session = Depends(get_db)):
    return db.scalars(
        select(InterviewSession).order_by(InterviewSession.session_id.desc())
    ).all()


@router.get("/{session_id}", response_model=InterviewSessionRead)
def get_session(session_id: int, db: Session = Depends(get_db)):
    return get_session_or_404(db, session_id)


@router.post("/{session_id}/start", response_model=InterviewSessionRead)
def start_session(session_id: int, db: Session = Depends(get_db)):
    interview = get_session_or_404(db, session_id)
    if interview.status != "created":
        raise HTTPException(
            status_code=409,
            detail=f"Session cannot be started from status '{interview.status}'",
        )
    interview.status = "in_progress"
    interview.started_at = utcnow()
    db.commit()
    db.refresh(interview)
    return interview


@router.post("/{session_id}/end", response_model=InterviewSessionRead)
def end_session(session_id: int, db: Session = Depends(get_db)):
    interview = get_session_or_404(db, session_id)
    if interview.status != "in_progress":
        raise HTTPException(
            status_code=409,
            detail=f"Session cannot be ended from status '{interview.status}'",
        )
    interview.status = "completed"
    interview.completed_at = utcnow()
    interview.current_question_id = None
    db.commit()
    db.refresh(interview)
    return interview
