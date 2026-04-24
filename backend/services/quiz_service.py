"""
services/quiz_service.py — Orchestrates the full pipeline:
  1. Receive uploaded files
  2. Parse each file into slides
  3. Format slides for the prompt
  4. Run Call 1 (concept extraction) + Call 2 (question generation)
  5. Return validated QuizResponse
"""

import logging
from fastapi import UploadFile, HTTPException

from config import settings
from parsers.file_parser import parse_file, format_slides_for_prompt
from chains.quiz_chain import run_quiz_chain
from models.schemas import QuizResponse

logger = logging.getLogger(__name__)

MAX_BYTES = settings.MAX_FILE_SIZE_MB * 1024 * 1024


async def generate_quiz(files: list[UploadFile]) -> QuizResponse:
    """
    Full pipeline from uploaded files to validated QuizResponse.
    Raises HTTPException on validation or API errors.
    """
    if not files:
        raise HTTPException(status_code=400, detail="No files uploaded.")

    all_slides = []

    for upload in files:
        mime = upload.content_type or ""
        if mime not in settings.ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=415,
                detail=f"Unsupported file type '{mime}' for '{upload.filename}'. "
                       f"Allowed: PDF, PPT, PPTX, JPG, PNG, WEBP."
            )

        file_bytes = await upload.read()
        if len(file_bytes) > MAX_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"'{upload.filename}' exceeds {settings.MAX_FILE_SIZE_MB}MB limit."
            )

        try:
            slides = parse_file(file_bytes, mime, upload.filename or "")
        except Exception as e:
            logger.exception(f"Failed to parse '{upload.filename}'")
            raise HTTPException(
                status_code=422,
                detail=f"Could not extract content from '{upload.filename}': {e}"
            )

        logger.info(
            f"Parsed '{upload.filename}': {len(slides)} slides, "
            f"{sum(1 for s in slides if s.has_content)} with content"
        )
        all_slides.extend(slides)

    usable = [s for s in all_slides if s.has_content]
    if not usable:
        raise HTTPException(
            status_code=422,
            detail="No usable content found. Please upload slides or documents with text."
        )

    slide_content = format_slides_for_prompt(all_slides)
    logger.info(f"Sending {len(slide_content)} chars through two-call chain")

    try:
        # Two-call chain: extraction + generation
        result, concept_map = await run_quiz_chain(slide_content)
    except ValueError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        logger.exception("Quiz chain failed")
        raise HTTPException(status_code=502, detail=f"AI generation failed: {e}")

    # Log concept map summary for debugging / future caching
    skipped = sum(1 for s in concept_map.slides if s.skipped)
    logger.info(
        f"Pipeline complete — '{result.title}' | "
        f"{len(result.questions)} questions | "
        f"{len(result.key_concepts)} key concepts | "
        f"{skipped} slides skipped in extraction"
    )

    return result