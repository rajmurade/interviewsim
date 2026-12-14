from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.database.models import Evaluation, InterviewSession, Question, Response
from app.schemas.performance import PerformanceRead
from app.services.performance_service import build_performance

router = APIRouter(tags=["performance"])


@router.get("/api/performance", response_model=PerformanceRead)
def get_performance(db: Session = Depends(get_db)):
    sessions = db.scalars(
        select(InterviewSession).order_by(InterviewSession.session_id)
    ).all()
    rows = db.execute(
        select(InterviewSession, Question.topic, Evaluation)
        .outerjoin(Response, Response.session_id == InterviewSession.session_id)
        .outerjoin(Question, Question.question_id == Response.question_id)
        .outerjoin(Evaluation, Evaluation.response_id == Response.response_id)
    ).all()
    return build_performance(sessions, rows)
