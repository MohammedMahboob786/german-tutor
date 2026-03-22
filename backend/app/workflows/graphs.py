from langgraph.graph import StateGraph, END
from app.workflows.state import (
    LessonState, QuizState, EvaluationState, PersonalizationState
)
from app.workflows.nodes.lesson_nodes import (
    retrieve_lesson_context, generate_lesson_content, store_lesson
)
from app.workflows.nodes.quiz_nodes import (
    retrieve_quiz_context, generate_quiz_questions, store_quiz_questions
)
from app.workflows.nodes.evaluation_nodes import (
    evaluate_answer, update_progress
)
from app.workflows.nodes.personalization_nodes import (
    analyze_performance, update_user_profile
)


# ─────────────────────────────────────────────
# LESSON GENERATION GRAPH
# Input → RAG Retrieve → Generate → Store → END
# ─────────────────────────────────────────────
def build_lesson_graph() -> StateGraph:
    graph = StateGraph(LessonState)

    graph.add_node("retrieve_context", retrieve_lesson_context)
    graph.add_node("generate_lesson", generate_lesson_content)
    graph.add_node("store_lesson",    store_lesson)

    graph.set_entry_point("retrieve_context")
    graph.add_edge("retrieve_context", "generate_lesson")
    graph.add_edge("generate_lesson",  "store_lesson")
    graph.add_edge("store_lesson",     END)

    return graph.compile()


# ─────────────────────────────────────────────
# QUIZ GENERATION GRAPH
# Input → RAG Retrieve → Generate → Store → END
# ─────────────────────────────────────────────
def build_quiz_graph() -> StateGraph:
    graph = StateGraph(QuizState)

    graph.add_node("retrieve_context",   retrieve_quiz_context)
    graph.add_node("generate_questions", generate_quiz_questions)
    graph.add_node("store_questions",    store_quiz_questions)

    graph.set_entry_point("retrieve_context")
    graph.add_edge("retrieve_context",   "generate_questions")
    graph.add_edge("generate_questions", "store_questions")
    graph.add_edge("store_questions",    END)

    return graph.compile()


# ─────────────────────────────────────────────
# EVALUATION GRAPH
# Input → Evaluate Answer → Update Progress → END
# ─────────────────────────────────────────────
def build_evaluation_graph() -> StateGraph:
    graph = StateGraph(EvaluationState)

    graph.add_node("evaluate_answer", evaluate_answer)
    graph.add_node("update_progress", update_progress)

    graph.set_entry_point("evaluate_answer")
    graph.add_edge("evaluate_answer", "update_progress")
    graph.add_edge("update_progress", END)

    return graph.compile()


# ─────────────────────────────────────────────
# PERSONALIZATION GRAPH
# Input → Analyze Performance → Update Profile → END
# ─────────────────────────────────────────────
def build_personalization_graph() -> StateGraph:
    graph = StateGraph(PersonalizationState)

    graph.add_node("analyze_performance", analyze_performance)
    graph.add_node("update_profile",      update_user_profile)

    graph.set_entry_point("analyze_performance")
    graph.add_edge("analyze_performance", "update_profile")
    graph.add_edge("update_profile",      END)

    return graph.compile()


# ─────────────────────────────────────────────
# Pre-compiled graph instances (import these)
# ─────────────────────────────────────────────
lesson_graph        = build_lesson_graph()
quiz_graph          = build_quiz_graph()
evaluation_graph    = build_evaluation_graph()
personalization_graph = build_personalization_graph()