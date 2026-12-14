from pydantic import BaseModel


class PerformanceTotals(BaseModel):
    sessions: int
    completed: int
    in_progress: int
    answers: int
    evaluated: int


class PerformanceTopic(BaseModel):
    topic: str
    answers: int
    avg: float


class PerformanceSession(BaseModel):
    session_id: int
    interview_type: str
    difficulty: str
    status: str
    date: str | None
    answered: int
    planned: int
    evaluated: int
    average: float | None


class PerformanceRead(BaseModel):
    totals: PerformanceTotals
    overall_average: float | None
    topics: list[PerformanceTopic]
    strong_topics: list[str]
    weak_topics: list[str]
    sessions: list[PerformanceSession]
