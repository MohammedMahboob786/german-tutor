import time
import logging
from typing import Optional, Generator
from groq import Groq
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
from app.core.config import settings

logger = logging.getLogger(__name__)


class GroqLLMService:
    """
    Reusable Groq LLM service layer.
    Handles API calls, retries, error handling, and streaming.
    """

    def __init__(self):
        self.client = Groq(api_key=settings.GROQ_API_KEY)
        self.fast_model = settings.GROQ_MODEL_FAST        # llama3-70b-8192
        self.large_model = settings.GROQ_MODEL_LARGE      # mixtral-8x7b-32768

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=2, max=10),
        retry=retry_if_exception_type(Exception),
        reraise=True,
    )
    def complete(
        self,
        prompt: str,
        system_prompt: str = "You are a helpful German language tutor.",
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 2048,
    ) -> str:
        """
        Single completion call. Returns full response string.
        Uses fast model by default.
        """
        model = model or self.fast_model

        start = time.time()
        try:
            response = self.client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user",   "content": prompt},
                ],
                temperature=temperature,
                max_tokens=max_tokens,
            )
            elapsed = time.time() - start
            logger.info(f"Groq [{model}] responded in {elapsed:.2f}s")
            return response.choices[0].message.content

        except Exception as e:
            logger.error(f"Groq API error: {e}")
            raise

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=2, max=10),
        retry=retry_if_exception_type(Exception),
        reraise=True,
    )
    def complete_with_history(
        self,
        messages: list[dict],
        system_prompt: str = "You are a helpful German language tutor.",
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 2048,
    ) -> str:
        """
        Multi-turn chat completion. Accepts full message history.
        Used for conversation practice.
        """
        model = model or self.fast_model

        full_messages = [{"role": "system", "content": system_prompt}] + messages

        try:
            response = self.client.chat.completions.create(
                model=model,
                messages=full_messages,
                temperature=temperature,
                max_tokens=max_tokens,
            )
            return response.choices[0].message.content

        except Exception as e:
            logger.error(f"Groq API error (history): {e}")
            raise

    def stream(
        self,
        prompt: str,
        system_prompt: str = "You are a helpful German language tutor.",
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 2048,
    ) -> Generator[str, None, None]:
        """
        Streaming completion. Yields text chunks as they arrive.
        Used for chat practice UI.
        """
        model = model or self.fast_model

        try:
            response = self.client.chat.completions.create(
                model=model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user",   "content": prompt},
                ],
                temperature=temperature,
                max_tokens=max_tokens,
                stream=True,
            )
            for chunk in response:
                delta = chunk.choices[0].delta.content
                if delta:
                    yield delta

        except Exception as e:
            logger.error(f"Groq streaming error: {e}")
            raise

    def stream_with_history(
        self,
        messages: list[dict],
        system_prompt: str = "You are a helpful German language tutor.",
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 2048,
    ) -> Generator[str, None, None]:
        """
        Streaming with full message history. Used for live chat UI.
        """
        model = model or self.fast_model
        full_messages = [{"role": "system", "content": system_prompt}] + messages

        try:
            response = self.client.chat.completions.create(
                model=model,
                messages=full_messages,
                temperature=temperature,
                max_tokens=max_tokens,
                stream=True,
            )
            for chunk in response:
                delta = chunk.choices[0].delta.content
                if delta:
                    yield delta

        except Exception as e:
            logger.error(f"Groq streaming error (history): {e}")
            raise


# Singleton instance — import this everywhere
llm_service = GroqLLMService()