from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints

# Public question shape: expected_concepts and evaluation_rubric stay server-side.
class QuestionPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    question_id: int
    question_text: str
    topic: str
    difficulty: str
    category: str


class ResponseSubmit(BaseModel):
    question_id: int
    response_text: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)
    ]


class ResponseRead(BaseModel):
    response_id: int
    question_id: int
    question_text: str
    response_text: str | None
    response_transcript: str | None
    created_at: datetime


class ResponseSubmitResult(BaseModel):
    response_id: int
    next_question: QuestionPublic | None
