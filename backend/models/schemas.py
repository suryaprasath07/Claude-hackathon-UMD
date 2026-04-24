"""
models/schemas.py — Pydantic models for request/response validation.
These mirror the TypeScript types in your frontend's types/index.ts.
"""

from pydantic import BaseModel, Field
from typing import Optional


# ── Outbound (what we send back to Next.js) ───────────────────────────────────

class QuizQuestion(BaseModel):
    id: int
    question: str
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct: int = Field(..., ge=0, le=3)   # index into options[]
    explanation: str


class KeyConcept(BaseModel):
    slide: Optional[str] = None   # e.g. "Slide 3" or None for image/PDF page
    concept: str
    detail: Optional[str] = None


class QuizResponse(BaseModel):
    title: str
    subject: str
    questions: list[QuizQuestion]
    key_concepts: list[KeyConcept]    # powers the Key Concepts panel in the UI


# ── Internal (used inside the service layer) ──────────────────────────────────

class ParsedSlide(BaseModel):
    index: int
    label: str          # "Slide 1", "Page 2", "Image", etc.
    text: str           # extracted text content
    has_content: bool   # False → skip question generation for this slide