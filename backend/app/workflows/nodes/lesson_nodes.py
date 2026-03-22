import logging
import json
from app.workflows.state import LessonState
from app.workflows.prompts import lesson_prompt
from app.services.llm_service import llm_service

logger = logging.getLogger(__name__)


def retrieve_lesson_context(state: LessonState) -> LessonState:
    """
    Node 1: RAG — retrieve relevant knowledge from pgvector.
    Uses sync DB session since LangGraph nodes are sync.
    """
    try:
        from app.services.embedding_service import embedding_service
        from app.db.database import sync_engine
        from sqlalchemy.orm import Session

        query = f"{state['topic']} {state['lesson_type']} {state['cefr_level']} German"

        with Session(sync_engine) as db:
            results = embedding_service.similarity_search(
                db=db,
                query=query,
                cefr_level=state["cefr_level"],
                top_k=5,
            )

        if results:
            context = "\n\n".join(
                f"[{r['content_type']} | {r['cefr_level']}]: {r['content']}"
                for r in results
            )
        else:
            context = "No specific context available. Generate based on standard German curriculum."

        logger.info(f"RAG retrieved {len(results)} chunks for lesson")
        return {**state, "rag_context": context}

    except Exception as e:
        logger.warning(f"RAG retrieval failed: {e}, continuing without context")
        return {**state, "rag_context": "Generate based on standard German curriculum."}


def generate_lesson_content(state: LessonState) -> LessonState:
    """
    Node 2: Call Groq LLM to generate lesson content.
    """
    try:
        prompt_value = lesson_prompt.format_messages(
            cefr_level=state["cefr_level"],
            topic=state["topic"],
            lesson_type=state["lesson_type"],
            learning_goals=state.get("learning_goals", "General German proficiency"),
            weak_areas=state.get("weak_areas", "None identified yet"),
            rag_context=state["rag_context"],
        )

        # Convert LangChain messages to plain string for Groq service
        system_msg = prompt_value[0].content
        user_msg = prompt_value[1].content

        content = llm_service.complete(
            prompt=user_msg,
            system_prompt=system_msg,
            temperature=0.7,
            max_tokens=3000,
        )

        # Extract a title from the first line
        lines = content.strip().split("\n")
        title = lines[0].replace("#", "").strip() if lines else f"German {state['topic']} - {state['cefr_level']}"

        logger.info(f"Lesson generated: {title}")
        return {**state, "lesson_content": content, "lesson_title": title}

    except Exception as e:
        logger.error(f"Lesson generation failed: {e}")
        return {**state, "error": str(e)}


def store_lesson(state: LessonState) -> LessonState:
    """
    Node 3: Persist lesson to PostgreSQL.
    """
    if state.get("error"):
        return state

    try:
        import uuid
        from app.db.database import sync_engine
        from sqlalchemy.orm import Session
        from app.models.lesson import Lesson, LessonType

        lesson_type_map = {
            "vocabulary": LessonType.VOCABULARY,
            "grammar": LessonType.GRAMMAR,
            "reading": LessonType.READING,
            "listening": LessonType.LISTENING,
            "speaking": LessonType.SPEAKING,
        }
        lesson_type = lesson_type_map.get(
            state["lesson_type"].lower(), LessonType.GRAMMAR
        )

        with Session(sync_engine) as db:
            lesson = Lesson(
                title=state["lesson_title"],
                content=state["lesson_content"],
                lesson_type=lesson_type,
                cefr_level=state["cefr_level"],
                topic=state["topic"],
                generated_for_user_id=uuid.UUID(state["user_id"]),
            )
            db.add(lesson)
            db.commit()
            db.refresh(lesson)
            lesson_id = str(lesson.id)

        logger.info(f"Lesson stored with ID: {lesson_id}")
        return {**state, "lesson_id": lesson_id}

    except Exception as e:
        logger.error(f"Lesson storage failed: {e}")
        return {**state, "error": str(e)}