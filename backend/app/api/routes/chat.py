from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.database import get_db
from app.models.user import User, UserProfile
from app.schemas.progress import ChatRequest
from app.api.deps import get_current_user
from app.services.llm_service import llm_service
from app.workflows.prompts import CONVERSATION_SYSTEM

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/stream")
async def chat_stream(
    payload: ChatRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(UserProfile).where(UserProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()
    cefr_level = profile.current_level.value if profile else "A1"

    system_prompt = CONVERSATION_SYSTEM.format(
        cefr_level=cefr_level,
        topic=payload.topic or "general conversation",
    )

    # Build message history
    messages = [
        {"role": m.role, "content": m.content}
        for m in payload.history
    ]
    messages.append({"role": "user", "content": payload.message})

    def stream_generator():
        for chunk in llm_service.stream_with_history(
            messages=messages,
            system_prompt=system_prompt,
            temperature=0.8,
        ):
            yield chunk

    return StreamingResponse(stream_generator(), media_type="text/plain")