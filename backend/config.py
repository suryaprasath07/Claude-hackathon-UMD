"""
config.py — All environment settings in one place.
Swap model, base URL, or question counts here without touching any logic.
"""

from pydantic_settings import BaseSettings
from typing import Literal


class Settings(BaseSettings):
    # ── DigitalOcean AI Agent ──────────────────────────────────────────────
    DO_API_KEY: str                                  # required
    DO_BASE_URL: str = "https://inference.do-ai.run/v1"
    DO_MODEL: str = "llama3.3-70b-instruct"

    # ── Question count bounds ──────────────────────────────────────────────
    MIN_QUESTIONS: int = 10
    MAX_QUESTIONS: int = 20
    # Claude decides the exact count based on depth — these are guardrails

    # ── File limits ────────────────────────────────────────────────────────
    MAX_FILE_SIZE_MB: int = 20
    ALLOWED_MIME_TYPES: list[str] = [
        "application/pdf",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "image/jpeg",
        "image/png",
        "image/webp",
    ]

    # ── LangChain ──────────────────────────────────────────────────────────
    TEMPERATURE: float = 0.3          # lower = more consistent JSON output
    MAX_TOKENS: int = 8192

    # ── CORS (allow Next.js dev server) ───────────────────────────────────
    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()