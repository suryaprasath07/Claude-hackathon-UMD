"""
services/quiz_service.py — Orchestrates the full pipeline:
  1. Receive uploaded files
  2. Parse each file into slides
  3. Format slides for the prompt
  4. Run the quiz chain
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
    Full pipeline from uploaded files → validated QuizResponse.
    Raises HTTPException on validation or API errors.
    """
    if not files:
        raise HTTPException(status_code=400, detail="No files uploaded.")

    all_slides = []

    for upload in files:
        # ── Validate content type ──────────────────────────────────────────
        mime = upload.content_type or ""
        if mime not in settings.ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=415,
                detail=f"Unsupported file type '{mime}' for file '{upload.filename}'. "
                       f"Allowed: PDF, PPT, PPTX, JPG, PNG, WEBP."
            )

        # ── Read and size-check ────────────────────────────────────────────
        file_bytes = await upload.read()
        if len(file_bytes) > MAX_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"File '{upload.filename}' exceeds {settings.MAX_FILE_SIZE_MB}MB limit."
            )

        # ── Parse into slides ──────────────────────────────────────────────
        try:
            slides = parse_file(file_bytes, mime, upload.filename or "")
        except Exception as e:
            logger.exception(f"Failed to parse file '{upload.filename}'")
            raise HTTPException(
                status_code=422,
                detail=f"Could not extract content from '{upload.filename}': {str(e)}"
            )

        logger.info(
            f"Parsed '{upload.filename}': {len(slides)} slides, "
            f"{sum(1 for s in slides if s.has_content)} usable"
        )
        all_slides.extend(slides)

    # ── Check we have something to work with ──────────────────────────────
    usable = [s for s in all_slides if s.has_content]
    if not usable:
        raise HTTPException(
            status_code=422,
            detail="No usable content found in the uploaded file(s). "
                   "Please upload slides or documents with text content."
        )

    # ── Format slides into prompt-ready text ──────────────────────────────
    slide_content = format_slides_for_prompt(all_slides)
    logger.info(f"Sending {len(slide_content)} chars to quiz chain ({len(usable)} usable slides)")

    # ── Run chain ─────────────────────────────────────────────────────────
    try:
        result = await run_quiz_chain(slide_content)
    except ValueError as e:
        # JSON parse failure from the model
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        logger.exception("Quiz chain failed")
        raise HTTPException(
            status_code=502,
            detail=f"AI generation failed: {str(e)}"
        )

    logger.info(
        f"Quiz generated: '{result.title}', "
        f"{len(result.questions)} questions, "
        f"{len(result.key_concepts)} key concepts"
    )
    return result