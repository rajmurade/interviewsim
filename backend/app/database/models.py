from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.db import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    user_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    password_hash: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    session_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    # Null for anonymous sessions; set to the owner for signed-in accounts.
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.user_id"), nullable=True)
    job_role: Mapped[str] = mapped_column(String, nullable=False)
    experience_level: Mapped[str] = mapped_column(String, nullable=False)
    interview_type: Mapped[str] = mapped_column(String, nullable=False)
    difficulty: Mapped[str] = mapped_column(String, nullable=False)
    duration: Mapped[int] = mapped_column(Integer, nullable=False)
    mode: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="created", nullable=False)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    # The question currently on the table; null until the first selection, cleared at the end.
    current_question_id: Mapped[int | None] = mapped_column(
        ForeignKey("questions.question_id"), nullable=True
    )


class Question(Base):
    __tablename__ = "questions"

    question_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    category: Mapped[str] = mapped_column(String, nullable=False)
    interview_type: Mapped[str] = mapped_column(
        String, nullable=False, default="technical"
    )
    topic: Mapped[str] = mapped_column(String, nullable=False)
    difficulty: Mapped[str] = mapped_column(String, nullable=False)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    expected_concepts: Mapped[list] = mapped_column(JSON, nullable=False)
    evaluation_rubric: Mapped[dict] = mapped_column(JSON, nullable=False)
    # Null means a bank question; set means generated for that one session only.
    session_id: Mapped[int | None] = mapped_column(
        ForeignKey("interview_sessions.session_id"), nullable=True
    )


class Response(Base):
    __tablename__ = "responses"

    response_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[int] = mapped_column(
        ForeignKey("interview_sessions.session_id"), nullable=False
    )
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.question_id"), nullable=False)
    # Text mode fills response_text, voice mode fills response_transcript; either may be absent.
    response_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    response_transcript: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Evaluation(Base):
    __tablename__ = "evaluations"

    evaluation_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    response_id: Mapped[int] = mapped_column(
        ForeignKey("responses.response_id"), nullable=False, unique=True
    )
    correctness_score: Mapped[int] = mapped_column(Integer, nullable=False)
    understanding_score: Mapped[int] = mapped_column(Integer, nullable=False)
    completeness_score: Mapped[int] = mapped_column(Integer, nullable=False)
    reasoning_score: Mapped[int] = mapped_column(Integer, nullable=False)
    practical_application_score: Mapped[int] = mapped_column(Integer, nullable=False)
    communication_score: Mapped[int] = mapped_column(Integer, nullable=False)
    correct_concepts: Mapped[list] = mapped_column(JSON, nullable=False)
    feedback: Mapped[str] = mapped_column(Text, nullable=False)
    missing_concepts: Mapped[list] = mapped_column(JSON, nullable=False)
    incorrect_claims: Mapped[list] = mapped_column(JSON, nullable=False)
    understanding_level: Mapped[str] = mapped_column(String, nullable=False)
    next_action: Mapped[str] = mapped_column(String, nullable=False)
    follow_up_question: Mapped[str | None] = mapped_column(Text, nullable=True)


class PerformanceHistory(Base):
    __tablename__ = "performance_history"

    record_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id"), nullable=False)
    topic: Mapped[str] = mapped_column(String, nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    session_id: Mapped[int] = mapped_column(
        ForeignKey("interview_sessions.session_id"), nullable=False
    )
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
