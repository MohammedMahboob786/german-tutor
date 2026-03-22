from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from datetime import datetime
import uuid, json

from app.db.database import get_db
from app.models.user import User, UserProfile
from app.models.lesson import Lesson
from app.models.quiz import Attempt
from app.models.progress import UserProgress
from app.schemas.progress import ProgressResponse, DashboardResponse, ChatRequest
from app.api.deps import get_current_user
from app.workflows.graphs import personalization_graph

router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Profile
    profile_result = await db.execute(
        select(UserProfile).where(UserProfile.user_id == current_user.id)
    )
    profile = profile_result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Total lessons
    lesson_count = await db.execute(
        select(func.count(Lesson.id)).where(
            Lesson.generated_for_user_id == current_user.id
        )
    )
    total_lessons = lesson_count.scalar() or 0

    # Attempts stats
    attempts_result = await db.execute(
        select(Attempt).where(Attempt.user_id == current_user.id)
    )
    attempts = attempts_result.scalars().all()
    total_attempts = len(attempts)
    correct_attempts = sum(1 for a in attempts if a.is_correct)
    overall_accuracy = (correct_attempts / total_attempts) if total_attempts > 0 else 0.0

    # Progress by topic
    progress_result = await db.execute(
        select(UserProgress)
        .where(UserProgress.user_id == current_user.id)
        .order_by(UserProgress.accuracy.asc())
    )
    progress_list = progress_result.scalars().all()

    # Due for review (spaced repetition)
    due_result = await db.execute(
        select(UserProgress).where(
            UserProgress.user_id == current_user.id,
            UserProgress.next_review <= datetime.utcnow(),
        )
    )
    due_list = due_result.scalars().all()

    # Weak areas from profile
    try:
        weak_areas = json.loads(profile.weak_areas or "[]")
    except Exception:
        weak_areas = []

    # Run personalization graph for recommendations
    attempt_history = [
        {
            "topic": a.feedback[:30] if a.feedback else "unknown",
            "score": a.score,
            "is_correct": a.is_correct,
        }
        for a in attempts[-10:]
    ]

    recent_topics = list({p.topic for p in progress_list})[:5]

    personalization_result = personalization_graph.invoke({
        "user_id": str(current_user.id),
        "current_level": profile.current_level.value,
        "recent_topics": recent_topics,
        "overall_accuracy": overall_accuracy,
        "weak_areas": weak_areas,
        "streak_days": profile.streak_days,
        "total_xp": profile.total_xp,
        "attempt_history": attempt_history,
        "recommended_level": "",
        "recommended_topic": "",
        "recommended_lesson_type": "",
        "difficulty_adjustment": "",
        "reasoning": "",
        "encouragement": "",
        "updated_weak_areas": [],
        "error": None,
    })

    return DashboardResponse(
        total_lessons=total_lessons,
        total_quizzes_taken=total_attempts,
        overall_accuracy=round(overall_accuracy * 100, 1),
        current_level=profile.current_level.value,
        streak_days=profile.streak_days,
        total_xp=profile.total_xp,
        weak_areas=weak_areas,
        recommended_topic=personalization_result.get("recommended_topic", "basics"),
        recommended_lesson_type=personalization_result.get("recommended_lesson_type", "grammar"),
        encouragement=personalization_result.get("encouragement", "Keep going!"),
        progress_by_topic=progress_list,
        due_for_review=due_list,
    )


@router.get("/topics", response_model=list[ProgressResponse])
async def get_topic_progress(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(UserProgress)
        .where(UserProgress.user_id == current_user.id)
        .order_by(UserProgress.last_reviewed.desc())
    )
    return result.scalars().all()