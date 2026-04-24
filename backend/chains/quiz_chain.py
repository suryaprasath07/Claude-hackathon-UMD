"""
chains/quiz_chain.py — Two sequential calls to DigitalOcean / Llama.

Call 1: raw slide text  ->  ConceptMap JSON
Call 2: ConceptMap JSON ->  QuizResponse JSON

Keeping them separate means:
  - Each call has a focused, smaller prompt.
  - The review in Call 2 is genuine: the model sees a clean concept map,
    not its own half-formed drafts mixed with the source material.
  - You can log / inspect the concept map between calls for debugging.
"""

import json
import logging
import re

from langchain_openai import ChatOpenAI
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnableSerializable

from config import settings
from prompts.quiz_prompts import (
    build_concept_extraction_prompt,
    build_question_generation_prompt,
)
from models.concept_map import ConceptMap
from models.schemas import QuizResponse

logger = logging.getLogger(__name__)


# -----------------------------------------------------------------------------
# Shared LLM instance
# -----------------------------------------------------------------------------

def _build_llm() -> ChatOpenAI:
    return ChatOpenAI(
        model=settings.DO_MODEL,
        api_key=settings.DO_API_KEY,
        base_url=settings.DO_BASE_URL,
        temperature=settings.TEMPERATURE,
        max_tokens=settings.MAX_TOKENS,
    )


# -----------------------------------------------------------------------------
# JSON cleaning helper (strips accidental markdown fences)
# -----------------------------------------------------------------------------

def _clean_json(raw: str) -> str:
    cleaned = re.sub(r"^```(?:json)?\s*", "", raw.strip())
    cleaned = re.sub(r"\s*```$", "", cleaned.strip())
    return cleaned.strip()


# -----------------------------------------------------------------------------
# Call 1 — Concept extraction
# -----------------------------------------------------------------------------

_extraction_chain: RunnableSerializable | None = None

def _get_extraction_chain() -> RunnableSerializable:
    global _extraction_chain
    if _extraction_chain is None:
        _extraction_chain = (
            build_concept_extraction_prompt()
            | _build_llm()
            | StrOutputParser()
        )
    return _extraction_chain


async def _run_extraction(slide_content: str) -> ConceptMap:
    """Call 1: slide text -> ConceptMap."""
    chain = _get_extraction_chain()
    logger.info(f"[Call 1] Extracting concepts from {len(slide_content)} chars")

    raw = await chain.ainvoke({"slide_content": slide_content})
    logger.debug(f"[Call 1] Raw output (first 500): {raw[:500]}")

    try:
        data = json.loads(_clean_json(raw))
        concept_map = ConceptMap(**data)
    except (json.JSONDecodeError, Exception) as e:
        logger.error(f"[Call 1] Parse failed: {e}\nRaw:\n{raw}")
        raise ValueError(f"Concept extraction returned invalid JSON: {e}") from e

    usable = sum(1 for s in concept_map.slides if not s.skipped)
    total_concepts = sum(len(s.concepts) for s in concept_map.slides if not s.skipped)
    high = sum(
        1 for s in concept_map.slides if not s.skipped
        for c in s.concepts if c.importance == "high"
    )
    logger.info(
        f"[Call 1] Done — '{concept_map.document_title}' | "
        f"{usable} usable slides | {total_concepts} concepts | {high} high-importance"
    )
    return concept_map


# -----------------------------------------------------------------------------
# Call 2 — Question generation + review
# -----------------------------------------------------------------------------

_generation_chain: RunnableSerializable | None = None

def _get_generation_chain() -> RunnableSerializable:
    global _generation_chain
    if _generation_chain is None:
        _generation_chain = (
            build_question_generation_prompt(
                min_questions=settings.MIN_QUESTIONS,
                max_questions=settings.MAX_QUESTIONS,
            )
            | _build_llm()
            | StrOutputParser()
        )
    return _generation_chain


async def _run_generation(concept_map: ConceptMap) -> QuizResponse:
    """Call 2: ConceptMap -> QuizResponse."""
    chain = _get_generation_chain()

    # Serialize the concept map cleanly for the prompt
    concept_map_json = concept_map.model_dump_json(indent=2)
    logger.info(f"[Call 2] Generating questions from concept map ({len(concept_map_json)} chars)")

    raw = await chain.ainvoke({"concept_map": concept_map_json})
    logger.debug(f"[Call 2] Raw output (first 500): {raw[:500]}")

    try:
        data = json.loads(_clean_json(raw))
        quiz = QuizResponse(**data)
    except (json.JSONDecodeError, Exception) as e:
        logger.error(f"[Call 2] Parse failed: {e}\nRaw:\n{raw}")
        raise ValueError(f"Question generation returned invalid JSON: {e}") from e

    logger.info(
        f"[Call 2] Done — {len(quiz.questions)} questions | "
        f"{len(quiz.key_concepts)} key concepts"
    )
    return quiz


# -----------------------------------------------------------------------------
# Public entry point — called by quiz_service
# -----------------------------------------------------------------------------

async def run_quiz_chain(slide_content: str) -> tuple[QuizResponse, ConceptMap]:
    """
    Full two-call pipeline.
    Returns both the final quiz and the intermediate concept map.
    The concept map is useful for logging, debugging, or future caching.
    """
    concept_map = await _run_extraction(slide_content)
    quiz = await _run_generation(concept_map)
    return quiz, concept_map