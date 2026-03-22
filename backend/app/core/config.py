from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # App
    APP_NAME: str = "GermanTutor"
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Database
    DATABASE_URL: str
    SYNC_DATABASE_URL: str

    # Groq
    GROQ_API_KEY: str
    # GROQ_MODEL_FAST: str = "llama3-70b-8192"
    # GROQ_MODEL_LARGE: str = "mixtral-8x7b-32768"
    GROQ_MODEL_FAST: str = "llama-3.3-70b-versatile"
    GROQ_MODEL_LARGE: str = "llama-3.1-8b-instant"

    # Embeddings
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    EMBEDDING_DIMENSION: int = 384

    class Config:
        env_file = ".env"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()