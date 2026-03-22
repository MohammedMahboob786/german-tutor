from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import uuid, json

from app.db.database import get_db
from app.models.user import User, UserProfile
from app.models.quiz import Quiz
from app.schemas.quiz import QuizRequest, QuizQuestionResponse, EvaluateRequest, EvaluateResponse
from app.api.deps import get_current_user
from app.workflows.graphs import quiz_graph, evaluation_graph

router = APIRouter(prefix="/quiz", tags=["quiz"])


@router.post("/generate", response_model=list[QuizQuestionResponse])
async def generate_quiz(
    payload: QuizRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(UserProfile).where(UserProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found")

    cefr_level = payload.cefr_level or profile.current_level.value

    try:
        weak_list = json.loads(profile.weak_areas or "[]")
        weak_str = ", ".join(weak_list) if weak_list else "general"
    except Exception:
        weak_str = "general"

    result_state = quiz_graph.invoke({
        "user_id": str(current_user.id),
        "cefr_level": cefr_level,
        "topic": payload.topic,
        "weak_areas": weak_str,
        "lesson_id": None,
        "lesson_context": f"Quiz on {payload.topic} for {cefr_level} level",
        "num_questions": payload.num_questions,
        "rag_context": "",
        "questions": [],
        "quiz_ids": [],
        "error": None,
    })

    if result_state.get("error"):
        raise HTTPException(status_code=500, detail=result_state["error"])

    # Fetch stored quiz questions
    quiz_results = await db.execute(
        select(Quiz).where(Quiz.id.in_([
            uuid.UUID(qid) for qid in result_state["quiz_ids"]
        ]))
    )
    quizzes = quiz_results.scalars().all()

    # Parse options JSON for response
    response = []
    for q in quizzes:
        response.append(QuizQuestionResponse(
            id=q.id,
            question=q.question,
            options=json.loads(q.options),
            cefr_level=q.cefr_level,
            topic=q.topic,
            quiz_type=q.quiz_type,
        ))
    return response


# @router.post("/evaluate", response_model=EvaluateResponse)
# async def evaluate_answer(
#     payload: EvaluateRequest,
#     db: AsyncSession = Depends(get_db),
#     current_user: User = Depends(get_current_user),
# ):
#     # Fetch the quiz to get correct answer
#     result = await db.execute(select(Quiz).where(Quiz.id == payload.quiz_id))
#     quiz = result.scalar_one_or_none()
#     if not quiz:
#         raise HTTPException(status_code=404, detail="Quiz not found")

#     result = await db.execute(
#         select(UserProfile).where(UserProfile.user_id == current_user.id)
#     )
#     profile = result.scalar_one_or_none()
#     cefr_level = profile.current_level.value if profile else "A1"

#     result_state = evaluation_graph.invoke({
#         "user_id": str(current_user.id),
#         "quiz_id": str(payload.quiz_id),
#         "question": payload.question,
#         "correct_answer": quiz.correct_answer,
#         "user_answer": payload.user_answer,
#         "cefr_level": cefr_level,
#         "topic": payload.topic,
#         "is_correct": False,
#         "score": 0.0,
#         "feedback": "",
#         "explanation": "",
#         "tip": "",
#         "weak_area_detected": None,
#         "error": None,
#     })

#     if result_state.get("error"):
#         raise HTTPException(status_code=500, detail=result_state["error"])

#     return EvaluateResponse(
#         is_correct=result_state["is_correct"],
#         score=result_state["score"],
#         feedback=result_state["feedback"],
#         explanation=result_state.get("explanation", ""),
#         tip=result_state.get("tip", ""),
#         weak_area_detected=result_state.get("weak_area_detected"),
#     )
    
    
@router.post("/evaluate", response_model=EvaluateResponse)
async def evaluate_answer(
    payload: EvaluateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Fetch quiz from DB
    result = await db.execute(select(Quiz).where(Quiz.id == payload.quiz_id))
    quiz = result.scalar_one_or_none()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    # Get user profile for level
    profile_result = await db.execute(
        select(UserProfile).where(UserProfile.user_id == current_user.id)
    )
    profile = profile_result.scalar_one_or_none()
    cefr_level = profile.current_level.value if profile else "A1"

    result_state = evaluation_graph.invoke({
        "user_id":       str(current_user.id),
        "quiz_id":       str(payload.quiz_id),
        "question":      payload.question,
        "correct_answer": quiz.correct_answer,   # always use DB value
        "user_answer":   payload.user_answer,
        "cefr_level":    cefr_level,
        "topic":         payload.topic,
        "is_correct":    False,
        "score":         0.0,
        "feedback":      "",
        "explanation":   "",
        "tip":           "",
        "weak_area_detected": None,
        "error":         None,
    })

    if result_state.get("error"):
        raise HTTPException(status_code=500, detail=result_state["error"])

    return EvaluateResponse(
        is_correct=result_state["is_correct"],
        score=result_state["score"],
        feedback=result_state["feedback"],
        explanation=result_state.get("explanation", ""),
        tip=result_state.get("tip", ""),
        weak_area_detected=result_state.get("weak_area_detected"),
    )