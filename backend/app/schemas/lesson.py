from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime


class LessonRequest(BaseModel):
    topic: str
    lesson_type: str = "grammar"       # vocabulary | grammar | reading | listening | speaking
    cefr_level: Optional[str] = None   # override user's level if provided


class LessonResponse(BaseModel):
    id: uuid.UUID
    title: str
    content: str
    lesson_type: str
    cefr_level: str
    topic: str
    created_at: datetime

    class Config:
        from_attributes = True