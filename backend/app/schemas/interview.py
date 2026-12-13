from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict

JobRole = Literal[
    "python",
    "frontend",
    "backend",
    "fullstack",
    "data_analyst",
    "data_scientist",
    "ml_engineer",
]
ExperienceLevel = Literal["beginner", "intermediate", "advanced"]
InterviewType = Literal["technical", "hr", "behavioural", "coding", "mixed"]
Difficulty = Literal["easy", "medium", "hard", "adaptive"]
Duration = Literal[10, 20, 30, 45]
Mode = Literal["voice", "text"]


class InterviewSessionCreate(BaseModel):
    job_role: JobRole
    experience_level: ExperienceLevel
    interview_type: InterviewType
    difficulty: Difficulty
    duration: Duration
    mode: Mode


class InterviewSessionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    session_id: int
    user_id: int | None
    job_role: str
    experience_level: str
    interview_type: str
    difficulty: str
    duration: int
    mode: str
    status: str
    started_at: datetime | None
    completed_at: datetime | None
