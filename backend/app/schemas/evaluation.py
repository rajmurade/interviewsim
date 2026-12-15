from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

UnderstandingLevel = Literal["weak", "partial", "good", "strong"]
NextAction = Literal["follow_up", "harder", "easier", "clarify", "next_topic", "end"]

# One shared bound for every concept list: at most 12 items, each at most 200 chars.
Concept = Annotated[str, StringConstraints(max_length=200)]
ConceptList = Annotated[list[Concept], Field(max_length=12)]


class EvaluationScores(BaseModel):
    correctness: int = Field(ge=0, le=10)
    understanding: int = Field(ge=0, le=10)
    completeness: int = Field(ge=0, le=10)
    reasoning: int = Field(ge=0, le=10)
    practical_application: int = Field(ge=0, le=10)
    communication: int = Field(ge=0, le=10)


class EvaluationOutput(BaseModel):
    scores: EvaluationScores
    correct_concepts: ConceptList
    missing_concepts: ConceptList
    incorrect_claims: ConceptList
    understanding_level: UnderstandingLevel
    next_action: NextAction
    # Spoken reaction to the answer; returned by POST only, never stored.
    interviewer_reply: Annotated[str, StringConstraints(max_length=240)]
    # The next question for every turn that does not end, not only follow-ups.
    follow_up_question: Annotated[str, StringConstraints(max_length=400)] | None
    topic: Annotated[str, StringConstraints(max_length=64)]
    feedback: Annotated[str, StringConstraints(max_length=2000)]


class EvaluationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    evaluation_id: int
    response_id: int
    correctness_score: int
    understanding_score: int
    completeness_score: int
    reasoning_score: int
    practical_application_score: int
    communication_score: int
    correct_concepts: list[str]
    missing_concepts: list[str]
    incorrect_claims: list[str]
    understanding_level: str
    next_action: str
    follow_up_question: str | None
    feedback: str
    # POST only: the model's spoken reaction and chosen topic. GET returns null.
    interviewer_reply: str | None = None
    topic: str | None = None
