from pydantic import BaseModel


class OverallRead(BaseModel):
    total_score: float
    questions_answered: int
    questions_evaluated: int
    questions_planned: int
    completed: bool
    summary: str


class TechnicalRead(BaseModel):
    correctness: float
    conceptual_understanding: float
    problem_solving: float


class CommunicationRead(BaseModel):
    communication: float


class TopicDetailRead(BaseModel):
    topic: str
    answers: int
    avg: float


class TopicAnalysisRead(BaseModel):
    details: list[TopicDetailRead]
    strong: list[str]
    needs_revision: list[str]


class AnswerScoresRead(BaseModel):
    correctness: int
    understanding: int
    completeness: int
    reasoning: int
    practical_application: int
    communication: int


class AnswerLevelRead(BaseModel):
    question_text: str
    response_text: str | None
    feedback: str | None
    missing_concepts: list[str]
    next_action: str | None
    scores: AnswerScoresRead | None


class ReportRead(BaseModel):
    overall: OverallRead
    technical: TechnicalRead
    communication: CommunicationRead
    topic_analysis: TopicAnalysisRead
    answer_level: list[AnswerLevelRead]
    recommended_practice: list[str]
    disclaimer: str
