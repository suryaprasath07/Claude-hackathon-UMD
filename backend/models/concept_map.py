from pydantic import BaseModel
from typing import Literal


class SlideConceptEntry(BaseModel):
    name: str
    type: Literal["conceptual", "procedural", "factual"]
    detail: str
    importance: Literal["high", "medium", "low"]


class SlideAnalysis(BaseModel):
    label: str
    skipped: bool
    skip_reason: str | None = None
    concepts: list[SlideConceptEntry]


class ConceptMap(BaseModel):
    document_title: str
    subject: str
    slides: list[SlideAnalysis]