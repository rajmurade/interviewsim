from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import current_user_optional
from app.database.db import get_db
from app.database.models import InterviewSession, User, utcnow
from app.schemas.interview import InterviewSessionCreate, InterviewSessionRead

router = APIRouter(prefix="/api/interviews", tags=["interviews"])


def get_session_or_404(
    db: Session, session_id: int, user: User | None
) -> InterviewSession:
    interview = db.get(InterviewSession, session_id)
    # 404, never 403: do not confirm that another account's session exists.
    if interview is None:
        raise HTTPException(status_code=404, detail="Session not found")
    if interview.user_id is None:
        if user is not None:
            raise HTTPException(status_code=404, detail="Session not found")
    elif user is None or interview.user_id != user.user_id:
        raise HTTPException(status_code=404, detail="Session not found")
    return interview


def require_in_progress(interview: InterviewSession) -> None:
    if interview.status != "in_progress":
        raise HTTPException(
            status_code=409,
            detail=f"Session is not in progress (status '{interview.status}')",
        )


@router.post("", status_code=201, response_model=InterviewSessionRead)
def create_session(
    payload: InterviewSessionCreate,
    db: Session = Depends(get_db),
    user: User | None = Depends(current_user_optional),
):
    interview = InterviewSession(
        **payload.model_dump(),
        user_id=user.user_id if user is not None else None,
    )
    db.add(interview)
    db.commit()
    db.refresh(interview)
    return interview


@router.get("", response_model=list[InterviewSessionRead])
def list_sessions(
    db: Session = Depends(get_db),
    user: User | None = Depends(current_user_optional),
):
    owner_filter = (
        InterviewSession.user_id.is_(None)
        if user is None
        else InterviewSession.user_id == user.user_id
    )
    return db.scalars(
        select(InterviewSession)
        .where(owner_filter)
        .order_by(InterviewSession.session_id.desc())
    ).all()


@router.get("/{session_id}", response_model=InterviewSessionRead)
def get_session(
    session_id: int,
    db: Session = Depends(get_db),
    user: User | None = Depends(current_user_optional),
):
    return get_session_or_404(db, session_id, user)


@router.post("/{session_id}/start", response_model=InterviewSessionRead)
def start_session(
    session_id: int,
    db: Session = Depends(get_db),
    user: User | None = Depends(current_user_optional),
):
    interview = get_session_or_404(db, session_id, user)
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
def end_session(
    session_id: int,
    db: Session = Depends(get_db),
    user: User | None = Depends(current_user_optional),
):
    interview = get_session_or_404(db, session_id, user)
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
