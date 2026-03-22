from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
import uuid


class UserRegister(BaseModel):
    email: EmailStr
    username: str
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserProfileUpdate(BaseModel):
    current_level: Optional[str] = None
    learning_goals: Optional[str] = None
    native_language: Optional[str] = None


class UserProfileResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    current_level: str
    learning_goals: Optional[str] = None
    weak_areas: Optional[str] = None
    native_language: str
    total_xp: int
    streak_days: int
    last_active: datetime

    model_config = {"from_attributes": True}

    @classmethod
    def model_validate(cls, obj, **kwargs):
        if hasattr(obj, "current_level") and hasattr(obj.current_level, "value"):
            obj.current_level = obj.current_level.value
        return super().model_validate(obj, **kwargs)


class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    username: str
    is_active: bool
    created_at: datetime
    profile: Optional[UserProfileResponse] = None

    model_config = {"from_attributes": True}