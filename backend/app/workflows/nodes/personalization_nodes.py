import json
import logging
from app.workflows.state import PersonalizationState
from app.workflows.prompts import personalization_prompt
from app.services.llm_service import llm_service

logger = logging.getLogger(__name__)


def analyze_performance(state: PersonalizationState) -> PersonalizationState:
    """Node 1: Call Groq to analyze performance and recommend next steps."""
    try:
        attempt_summary = "\n".join(
            f"- Topic: {a.get('topic', 'N/A')}, "
            f"Score: {a.get('score', 0):.0%}, "
            f"Correct: {a.get('is_correct', False)}"
            for a in state.get("attempt_history", [])[-10:]  # last 10 attempts
        ) or "No attempts yet."

        prompt_value = personalization_prompt.format_messages(
            current_level=state["current_level"],
            recent_topics=", ".join(state.get("recent_topics", [])) or "None yet",
            overall_accuracy=round(state.get("overall_accuracy", 0) * 100, 1),
            weak_areas=", ".join(state.get("weak_areas", [])) or "None identified",
            streak_days=state.get("streak_days", 0),
            total_xp=state.get("total_xp", 0),
            attempt_history=attempt_summary,
        )

        system_msg = prompt_value[0].content
        user_msg = prompt_value[1].content

        raw = llm_service.complete(
            prompt=user_msg,
            system_prompt=system_msg,
            temperature=0.4,
            max_tokens=800,
        )

        cleaned = raw.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("```")[1]
            if cleaned.startswith("json"):
                cleaned = cleaned[4:]
        cleaned = cleaned.strip()

        result = json.loads(cleaned)

        return {
            **state,
            "recommended_level": result.get("recommended_level", state["current_level"]),
            "recommended_topic": result.get("recommended_topic", "basics"),
            "recommended_lesson_type": result.get("recommended_lesson_type", "grammar"),
            "difficulty_adjustment": result.get("difficulty_adjustment", "maintain"),
            "reasoning": result.get("reasoning", ""),
            "encouragement": result.get("encouragement", "Keep going!"),
            "updated_weak_areas": result.get("weak_areas", state.get("weak_areas", [])),
        }

    except Exception as e:
        logger.error(f"Personalization failed: {e}")
        return {
            **state,
            "recommended_level": state["current_level"],
            "recommended_topic": "basics",
            "recommended_lesson_type": "grammar",
            "difficulty_adjustment": "maintain",
            "reasoning": "Could not analyze performance.",
            "encouragement": "Keep practicing!",
            "updated_weak_areas": state.get("weak_areas", []),
            "error": str(e),
        }


def update_user_profile(state: PersonalizationState) -> PersonalizationState:
    """Node 2: Update user profile with new recommendations."""
    try:
        import uuid
        import json as json_lib
        from app.db.database import sync_engine
        from sqlalchemy.orm import Session
        from sqlalchemy import select
        from app.models.user import UserProfile, CEFRLevel

        with Session(sync_engine) as db:
            stmt = select(UserProfile).where(
                UserProfile.user_id == uuid.UUID(state["user_id"])
            )
            profile = db.execute(stmt).scalar_one_or_none()

            if profile:
                profile.weak_areas = json_lib.dumps(state.get("updated_weak_areas", []))
                # Only promote level if recommended
                if state.get("difficulty_adjustment") == "increase":
                    level_order = ["A1", "A2", "B1", "B2", "C1", "C2"]
                    current_idx = level_order.index(profile.current_level.value)
                    if current_idx < len(level_order) - 1:
                        new_level = level_order[current_idx + 1]
                        profile.current_level = CEFRLevel(new_level)
                        logger.info(f"User promoted to {new_level}")
                db.commit()

        return state

    except Exception as e:
        logger.error(f"Profile update failed: {e}")
        return {**state, "error": str(e)}