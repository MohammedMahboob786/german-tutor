from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import uuid

from app.db.database import get_db
from app.models.user import User, UserProfile
from app.models.lesson import Lesson
from app.schemas.lesson import LessonRequest, LessonResponse
from app.api.deps import get_current_user
from app.workflows.graphs import lesson_graph

router = APIRouter(prefix="/lesson", tags=["lesson"])


@router.post("/generate", response_model=LessonResponse)
async def generate_lesson(
    payload: LessonRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Get user profile for level + weak areas
    result = await db.execute(
        select(UserProfile).where(UserProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found")

    cefr_level = payload.cefr_level or profile.current_level.value

    import json
    weak_areas = profile.weak_areas or "[]"
    try:
        weak_list = json.loads(weak_areas)
        weak_str = ", ".join(weak_list) if weak_list else "none identified yet"
    except Exception:
        weak_str = "none identified yet"

    # Run LangGraph lesson workflow
    result_state = lesson_graph.invoke({
        "user_id": str(current_user.id),
        "cefr_level": cefr_level,
        "topic": payload.topic,
        "lesson_type": payload.lesson_type,
        "learning_goals": profile.learning_goals or "General German proficiency",
        "weak_areas": weak_str,
        "rag_context": "",
        "lesson_content": "",
        "lesson_title": "",
        "lesson_id": None,
        "error": None,
    })

    if result_state.get("error"):
        raise HTTPException(status_code=500, detail=result_state["error"])

    # Fetch the stored lesson
    lesson_result = await db.execute(
        select(Lesson).where(Lesson.id == uuid.UUID(result_state["lesson_id"]))
    )
    lesson = lesson_result.scalar_one_or_none()
    if not lesson:
        raise HTTPException(status_code=500, detail="Lesson was not stored correctly")

    return lesson


@router.get("/history", response_model=list[LessonResponse])
async def get_lesson_history(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = 10,
):
    result = await db.execute(
        select(Lesson)
        .where(Lesson.generated_for_user_id == current_user.id)
        .order_by(Lesson.created_at.desc())
        .limit(limit)
    )
    return result.scalars().all()


@router.get("/{lesson_id}", response_model=LessonResponse)
async def get_lesson(
    lesson_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Lesson).where(Lesson.id == lesson_id))
    lesson = result.scalar_one_or_none()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return lesson