"""
main.py — FastAPI application entry point.

Run with:
  uvicorn main:app --reload --port 8000
"""

import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from api.routes.quiz import router as quiz_router

# ── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="QuizGen API",
    description="Turns lecture slides and PDFs into adaptive quizzes using Claude.",
    version="1.0.0",
)

# ── CORS — allow Next.js dev server ──────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ────────────────────────────────────────────────────────────────────
app.include_router(quiz_router, prefix="/api")


@app.on_event("startup")
async def startup():
    logging.getLogger(__name__).info(
        f"QuizGen API started | Model: {settings.DO_MODEL} | "
        f"Questions: {settings.MIN_QUESTIONS}–{settings.MAX_QUESTIONS}"
    )