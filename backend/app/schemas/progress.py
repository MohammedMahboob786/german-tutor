from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime


class ProgressResponse(BaseModel):
    id: uuid.UUID
    topic: str
    cefr_level: str
    correct_count: int
    total_count: int
    accuracy: float
    last_reviewed: datetime
    next_review: datetime
    interval_days: int
    repetitions: int

    class Config:
        from_attributes = True


class DashboardResponse(BaseModel):
    total_lessons: int
    total_quizzes_taken: int
    overall_accuracy: float
    current_level: str
    streak_days: int
    total_xp: int
    weak_areas: list[str]
    recommended_topic: str
    recommended_lesson_type: str
    encouragement: str
    progress_by_topic: list[ProgressResponse]
    due_for_review: list[ProgressResponse]


class ChatMessage(BaseModel):
    role: str       # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = []
    topic: Optional[str] = "general conversation"