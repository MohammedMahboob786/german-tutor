import json
import logging
from app.workflows.state import EvaluationState
from app.workflows.prompts import evaluation_prompt
from app.services.llm_service import llm_service

logger = logging.getLogger(__name__)


def evaluate_answer(state: EvaluationState) -> EvaluationState:
    """Node 1: Call Groq to evaluate the student's answer."""
    try:
        prompt_value = evaluation_prompt.format_messages(
            question=state["question"],
            correct_answer=state["correct_answer"],
            user_answer=state["user_answer"],
            cefr_level=state["cefr_level"],
            topic=state["topic"],
        )

        system_msg = prompt_value[0].content
        user_msg = prompt_value[1].content

        raw = llm_service.complete(
            prompt=user_msg,
            system_prompt=system_msg,
            temperature=0.3,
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
            "is_correct": result.get("is_correct", False),
            "score": float(result.get("score", 0.0)),
            "feedback": result.get("feedback", ""),
            "explanation": result.get("explanation", ""),
            "tip": result.get("tip", ""),
            "weak_area_detected": result.get("weak_area_detected"),
        }

    except Exception as e:
        logger.error(f"Evaluation failed: {e}")
        return {
            **state,
            "is_correct": False,
            "score": 0.0,
            "feedback": "Evaluation failed. Please try again.",
            "error": str(e),
        }


def update_progress(state: EvaluationState) -> EvaluationState:
    """Node 2: Update user progress and attempt record in PostgreSQL."""
    try:
        import uuid
        from datetime import datetime, timedelta
        from app.db.database import sync_engine
        from sqlalchemy.orm import Session
        from sqlalchemy import select
        from app.models.quiz import Attempt
        from app.models.progress import UserProgress

        with Session(sync_engine) as db:
            # Store the attempt
            attempt = Attempt(
                user_id=uuid.UUID(state["user_id"]),
                quiz_id=uuid.UUID(state["quiz_id"]),
                user_answer=state["user_answer"],
                is_correct=state["is_correct"],
                score=state["score"],
                feedback=state["feedback"],
            )
            db.add(attempt)

            # Update or create UserProgress for this topic
            stmt = select(UserProgress).where(
                UserProgress.user_id == uuid.UUID(state["user_id"]),
                UserProgress.topic == state["topic"],
                UserProgress.cefr_level == state["cefr_level"],
            )
            progress = db.execute(stmt).scalar_one_or_none()

            if progress:
                progress.total_count += 1
                progress.correct_count += 1 if state["is_correct"] else 0
                progress.accuracy = progress.correct_count / progress.total_count
                progress.last_reviewed = datetime.utcnow()

                # SM-2 Spaced Repetition Algorithm
                quality = 5 if state["score"] >= 0.9 else \
                          4 if state["score"] >= 0.7 else \
                          3 if state["score"] >= 0.5 else 1

                if quality >= 3:
                    if progress.repetitions == 0:
                        progress.interval_days = 1
                    elif progress.repetitions == 1:
                        progress.interval_days = 6
                    else:
                        progress.interval_days = round(
                            progress.interval_days * progress.ease_factor
                        )
                    progress.ease_factor = max(
                        1.3,
                        progress.ease_factor + 0.1 - (5 - quality) * 0.08
                    )
                    progress.repetitions += 1
                else:
                    progress.repetitions = 0
                    progress.interval_days = 1

                progress.next_review = datetime.utcnow() + timedelta(
                    days=progress.interval_days
                )
            else:
                # First attempt on this topic
                progress = UserProgress(
                    user_id=uuid.UUID(state["user_id"]),
                    topic=state["topic"],
                    cefr_level=state["cefr_level"],
                    correct_count=1 if state["is_correct"] else 0,
                    total_count=1,
                    accuracy=state["score"],
                )
                db.add(progress)

            db.commit()

        logger.info(f"Progress updated for user {state['user_id']}, topic {state['topic']}")
        return state

    except Exception as e:
        logger.error(f"Progress update failed: {e}")
        return {**state, "error": str(e)}