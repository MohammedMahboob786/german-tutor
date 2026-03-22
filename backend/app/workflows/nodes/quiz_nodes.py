import json
import logging
from app.workflows.state import QuizState
from app.workflows.prompts import quiz_prompt
from app.services.llm_service import llm_service

logger = logging.getLogger(__name__)


def retrieve_quiz_context(state: QuizState) -> QuizState:
    """Node 1: RAG retrieval for quiz generation."""
    try:
        from app.services.embedding_service import embedding_service
        from app.db.database import sync_engine
        from sqlalchemy.orm import Session

        query = f"{state['topic']} quiz {state['weak_areas']} {state['cefr_level']}"

        with Session(sync_engine) as db:
            results = embedding_service.similarity_search(
                db=db,
                query=query,
                cefr_level=state["cefr_level"],
                top_k=4,
            )

        context = "\n\n".join(
            f"[{r['content_type']}]: {r['content']}" for r in results
        ) if results else "Generate based on standard German curriculum."

        return {**state, "rag_context": context}

    except Exception as e:
        logger.warning(f"Quiz RAG failed: {e}")
        return {**state, "rag_context": "Generate based on standard German curriculum."}


def generate_quiz_questions(state: QuizState) -> QuizState:
    """Node 2: Call Groq to generate quiz questions."""
    try:
        prompt_value = quiz_prompt.format_messages(
            num_questions=state.get("num_questions", 5),
            cefr_level=state["cefr_level"],
            topic=state["topic"],
            weak_areas=state.get("weak_areas", "general"),
            lesson_context=state.get("lesson_context", "General German lesson"),
            rag_context=state["rag_context"],
        )

        system_msg = prompt_value[0].content
        user_msg = prompt_value[1].content

        raw = llm_service.complete(
            prompt=user_msg,
            system_prompt=system_msg,
            temperature=0.6,
            max_tokens=2000,
        )

        # Strip markdown fences if model added them
        cleaned = raw.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("```")[1]
            if cleaned.startswith("json"):
                cleaned = cleaned[4:]
        cleaned = cleaned.strip()

        parsed = json.loads(cleaned)
        questions = parsed.get("questions", [])

        logger.info(f"Generated {len(questions)} quiz questions")
        return {**state, "questions": questions}

    except Exception as e:
        logger.error(f"Quiz generation failed: {e}")
        return {**state, "error": str(e), "questions": []}


def store_quiz_questions(state: QuizState) -> QuizState:
    """Node 3: Store quiz questions in PostgreSQL."""
    if state.get("error") or not state.get("questions"):
        return state

    try:
        import json as json_lib
        from app.db.database import sync_engine
        from sqlalchemy.orm import Session
        from app.models.quiz import Quiz

        quiz_ids = []

        with Session(sync_engine) as db:
            for q in state["questions"]:
                quiz = Quiz(
                    lesson_id=None,
                    question=q["question"],
                    options=json_lib.dumps(q["options"]),
                    correct_answer=q["correct_answer"],
                    explanation=q.get("explanation", ""),
                    quiz_type=q.get("quiz_type", "multiple_choice"),
                    cefr_level=state["cefr_level"],
                    topic=state["topic"],
                )
                db.add(quiz)
                db.flush()
                quiz_ids.append(str(quiz.id))
            db.commit()

        logger.info(f"Stored {len(quiz_ids)} quiz questions")
        return {**state, "quiz_ids": quiz_ids}

    except Exception as e:
        logger.error(f"Quiz storage failed: {e}")
        return {**state, "error": str(e)}