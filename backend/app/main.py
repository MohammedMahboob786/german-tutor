from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.routes import auth, lesson, quiz, progress, chat

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered German language learning API",
    version="1.0.0",
)

# CORS — allow React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all routers
app.include_router(auth.router)
app.include_router(lesson.router)
app.include_router(quiz.router)
app.include_router(progress.router)
app.include_router(chat.router)


@app.get("/")
async def root():
    return {"message": f"Welcome to {settings.APP_NAME} API", "status": "running"}


@app.get("/health")
async def health():
    return {"status": "healthy"}