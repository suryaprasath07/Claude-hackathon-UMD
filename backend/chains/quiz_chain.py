"""
chains/quiz_chain.py — LangChain chain that calls DigitalOcean's AI Agent API.

DigitalOcean's GenAI API is OpenAI-compatible, so we use ChatOpenAI
with a custom base_url and api_key pointing at DO.

The chain is:  prompt | llm | output_parser
"""

import json
import logging
import re
from typing import Any

from langchain_openai import ChatOpenAI
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnableSerializable

from config import settings
from prompts.quiz_prompts import build_quiz_prompt
from models.schemas import QuizResponse

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# LLM — wired to DigitalOcean's OpenAI-compatible endpoint
# ─────────────────────────────────────────────────────────────────────────────

def _build_llm() -> ChatOpenAI:
    """
    Builds the LangChain LLM pointed at DigitalOcean's AI Agent API.

    DO's API is OpenAI-compatible:
      POST {DO_BASE_URL}/chat/completions
      Authorization: Bearer {DO_API_KEY}
    """
    return ChatOpenAI(
        model=settings.DO_MODEL,
        api_key=settings.DO_API_KEY,          # type: ignore[arg-type]
        base_url=settings.DO_BASE_URL,
        temperature=settings.TEMPERATURE,
        max_tokens=settings.MAX_TOKENS,
        # Instruct the model to return JSON — DO passes this through to Claude
        model_kwargs={"response_format": {"type": "text"}},  # plain text; we parse manually
    )


# ─────────────────────────────────────────────────────────────────────────────
# Output parser — strips any accidental markdown and validates JSON
# ─────────────────────────────────────────────────────────────────────────────

def _parse_quiz_json(raw: str) -> QuizResponse:
    """
    Cleans the LLM output and parses it into a validated QuizResponse.
    Handles the common case where the model wraps JSON in ```json fences.
    """
    # Strip markdown code fences if present
    cleaned = re.sub(r"^```(?:json)?\s*", "", raw.strip())
    cleaned = re.sub(r"\s*```$", "", cleaned.strip())

    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as e:
        logger.error(f"JSON parse failed.\nRaw output:\n{raw}\nError: {e}")
        raise ValueError(f"Model returned invalid JSON: {e}") from e

    return QuizResponse(**data)


# ─────────────────────────────────────────────────────────────────────────────
# Public chain builder
# ─────────────────────────────────────────────────────────────────────────────

def build_quiz_chain() -> RunnableSerializable:
    """
    Returns a LangChain Runnable:
      Input:  {"slide_content": str}
      Output: str (raw JSON from LLM)

    The caller (quiz_service) is responsible for calling _parse_quiz_json.
    Keeping parsing separate makes it easy to retry just the parse step.
    """
    prompt = build_quiz_prompt(
        min_questions=settings.MIN_QUESTIONS,
        max_questions=settings.MAX_QUESTIONS,
    )
    llm = _build_llm()
    str_parser = StrOutputParser()

    return prompt | llm | str_parser


# Singleton — built once, reused across requests
_chain: RunnableSerializable | None = None


def get_quiz_chain() -> RunnableSerializable:
    global _chain
    if _chain is None:
        _chain = build_quiz_chain()
    return _chain


async def run_quiz_chain(slide_content: str) -> QuizResponse:
    """
    Main entry point called by quiz_service.
    Runs the chain and validates the output.
    """
    chain = get_quiz_chain()
    logger.info(f"Running quiz chain on {len(slide_content)} chars of slide content")

    raw_output: str = await chain.ainvoke({"slide_content": slide_content})

    logger.debug(f"Raw LLM output (first 500 chars): {raw_output[:500]}")
    return _parse_quiz_json(raw_output)