from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.interviews import get_session_or_404
from app.database.db import get_db
from app.database.models import Evaluation, Question, Response
from app.schemas.report import ReportRead
from app.services.report_service import build_report

router = APIRouter(prefix="/api/interviews", tags=["reports"])


@router.get("/{session_id}/report", response_model=ReportRead)
def get_report(session_id: int, db: Session = Depends(get_db)):
    interview = get_session_or_404(db, session_id)
    rows = db.execute(
        select(Response, Question, Evaluation)
        .join(Question, Response.question_id == Question.question_id)
        .outerjoin(Evaluation, Evaluation.response_id == Response.response_id)
        .where(Response.session_id == session_id)
        .order_by(Response.response_id)
    ).all()
    return build_report(interview, rows)
