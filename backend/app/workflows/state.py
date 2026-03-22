from typing import TypedDict, Optional, Any
from datetime import datetime


class LessonState(TypedDict):
    """State flowing through the Lesson Generation Graph."""
    # Inputs
    user_id: str
    cefr_level: str
    topic: str
    lesson_type: str
    learning_goals: str
    weak_areas: str
    # RAG
    rag_context: str
    # Output
    lesson_content: str
    lesson_title: str
    lesson_id: Optional[str]
    error: Optional[str]


class QuizState(TypedDict):
    """State flowing through the Quiz Generation Graph."""
    # Inputs
    user_id: str
    cefr_level: str
    topic: str
    weak_areas: str
    lesson_id: Optional[str]
    lesson_context: str
    num_questions: int
    # RAG
    rag_context: str
    # Output
    questions: list[dict]
    quiz_ids: list[str]
    error: Optional[str]


class EvaluationState(TypedDict):
    """State flowing through the Evaluation Graph."""
    # Inputs
    user_id: str
    quiz_id: str
    question: str
    correct_answer: str
    user_answer: str
    cefr_level: str
    topic: str
    # Output
    is_correct: bool
    score: float
    feedback: str
    explanation: str
    tip: str
    weak_area_detected: Optional[str]
    error: Optional[str]


class PersonalizationState(TypedDict):
    """State flowing through the Personalization Graph."""
    # Inputs
    user_id: str
    current_level: str
    recent_topics: list[str]
    overall_accuracy: float
    weak_areas: list[str]
    streak_days: int
    total_xp: int
    attempt_history: list[dict]
    # Output
    recommended_level: str
    recommended_topic: str
    recommended_lesson_type: str
    difficulty_adjustment: str
    reasoning: str
    encouragement: str
    updated_weak_areas: list[str]
    error: Optional[str]