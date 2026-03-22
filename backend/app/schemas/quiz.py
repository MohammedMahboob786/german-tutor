from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime


class QuizRequest(BaseModel):
    topic: str
    num_questions: int = 5
    cefr_level: Optional[str] = None


class QuizQuestionResponse(BaseModel):
    id: uuid.UUID
    question: str
    options: list[str]
    cefr_level: str
    topic: str
    quiz_type: str

    class Config:
        from_attributes = True


class EvaluateRequest(BaseModel):
    quiz_id: uuid.UUID
    question: str
    correct_answer: Optional[str]= None
    user_answer: str
    topic: str


class EvaluateResponse(BaseModel):
    is_correct: bool
    score: float
    feedback: str
    explanation: str
    tip: str
    weak_area_detected: Optional[str]