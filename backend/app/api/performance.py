from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import current_user_optional, require_user
from app.database.db import get_db
from app.database.models import Evaluation, InterviewSession, Question, Response, User
from app.schemas.performance import PerformanceRead
from app.services.performance_service import build_performance

router = APIRouter(tags=["performance"])


def _build(db: Session, user: User | None) -> PerformanceRead:
    owner_filter = (
        InterviewSession.user_id.is_(None)
        if user is None
        else InterviewSession.user_id == user.user_id
    )
    sessions = db.scalars(
        select(InterviewSession)
        .where(owner_filter)
        .order_by(InterviewSession.session_id)
    ).all()
    rows = db.execute(
        select(InterviewSession, Question.topic, Evaluation)
        .outerjoin(Response, Response.session_id == InterviewSession.session_id)
        .outerjoin(Question, Question.question_id == Response.question_id)
        .outerjoin(Evaluation, Evaluation.response_id == Response.response_id)
        .where(owner_filter)
    ).all()
    return build_performance(sessions, rows)


@router.get("/api/performance", response_model=PerformanceRead)
def get_performance(
    db: Session = Depends(get_db),
    user: User | None = Depends(current_user_optional),
):
    return _build(db, user)


@router.get("/api/users/me/performance", response_model=PerformanceRead)
def get_my_performance(
    db: Session = Depends(get_db),
    user: User = Depends(require_user),
):
    return _build(db, user)
