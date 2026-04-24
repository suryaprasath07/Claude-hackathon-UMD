"""
parsers/file_parser.py — Extracts text from uploaded files, slide by slide.

Each parser returns a list of ParsedSlide objects.
Add new parsers here for new file types — the service layer calls
parse_file() and doesn't care about the format.
"""

import io
import logging
from pathlib import Path
from typing import IO

from models.schemas import ParsedSlide

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _has_content(text: str, min_chars: int = 40) -> bool:
    """A slide is considered content-bearing if it has enough non-whitespace chars."""
    return len(text.strip()) >= min_chars


# ─────────────────────────────────────────────────────────────────────────────
# PDF parser
# ─────────────────────────────────────────────────────────────────────────────

def parse_pdf(file_bytes: bytes) -> list[ParsedSlide]:
    """Extract text from each page of a PDF."""
    try:
        import pdfplumber
    except ImportError:
        raise RuntimeError("pdfplumber not installed. Run: pip install pdfplumber")

    slides: list[ParsedSlide] = []
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        for i, page in enumerate(pdf.pages, start=1):
            text = page.extract_text() or ""
            # Also pull table content if present
            for table in page.extract_tables():
                for row in table:
                    text += " | ".join(cell or "" for cell in row if cell) + "\n"

            slides.append(ParsedSlide(
                index=i,
                label=f"Page {i}",
                text=text.strip(),
                has_content=_has_content(text),
            ))

    logger.info(f"PDF parsed: {len(slides)} pages, "
                f"{sum(1 for s in slides if s.has_content)} with content")
    return slides


# ─────────────────────────────────────────────────────────────────────────────
# PowerPoint parser (PPT / PPTX)
# ─────────────────────────────────────────────────────────────────────────────

def parse_pptx(file_bytes: bytes) -> list[ParsedSlide]:
    """Extract text from each slide of a PPTX file."""
    try:
        from pptx import Presentation
        from pptx.util import Pt
    except ImportError:
        raise RuntimeError("python-pptx not installed. Run: pip install python-pptx")

    slides: list[ParsedSlide] = []
    prs = Presentation(io.BytesIO(file_bytes))

    for i, slide in enumerate(prs.slides, start=1):
        parts: list[str] = []

        # Slide title (usually the most important text)
        if slide.shapes.title and slide.shapes.title.text.strip():
            parts.append(f"[Title] {slide.shapes.title.text.strip()}")

        # All text frames
        for shape in slide.shapes:
            if not shape.has_text_frame:
                continue
            if shape == slide.shapes.title:
                continue  # already handled above
            for para in shape.text_frame.paragraphs:
                line = para.text.strip()
                if line:
                    # Preserve bullet hierarchy via leading spaces
                    indent = "  " * (para.level or 0)
                    parts.append(f"{indent}{line}")

        # Speaker notes can be valuable study material
        if slide.has_notes_slide:
            notes_text = slide.notes_slide.notes_text_frame.text.strip()
            if notes_text:
                parts.append(f"[Speaker Notes] {notes_text}")

        text = "\n".join(parts)
        slides.append(ParsedSlide(
            index=i,
            label=f"Slide {i}",
            text=text,
            has_content=_has_content(text),
        ))

    logger.info(f"PPTX parsed: {len(slides)} slides, "
                f"{sum(1 for s in slides if s.has_content)} with content")
    return slides


# ─────────────────────────────────────────────────────────────────────────────
# Image parser (JPEG, PNG, WEBP)
# For images, we can't extract text directly — we describe them for Claude
# ─────────────────────────────────────────────────────────────────────────────

def parse_image(file_bytes: bytes, filename: str = "image") -> list[ParsedSlide]:
    """
    Image files are not supported with text-only models.
    We return a slide marked as no content so it gets skipped cleanly.
    """
    logger.warning(f"Image file '{filename}' skipped — text-only model in use.")
    return [ParsedSlide(
        index=1,
        label="Image",
        text="",
        has_content=False,
    )]


# ─────────────────────────────────────────────────────────────────────────────
# Public entry point
# ─────────────────────────────────────────────────────────────────────────────

MIME_TO_PARSER = {
    "application/pdf": parse_pdf,
    "application/vnd.ms-powerpoint": parse_pptx,
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": parse_pptx,
    "image/jpeg": parse_image,
    "image/png": parse_image,
    "image/webp": parse_image,
}


def parse_file(file_bytes: bytes, mime_type: str, filename: str = "") -> list[ParsedSlide]:
    """
    Dispatch to the correct parser based on MIME type.
    Raises ValueError for unsupported types.
    """
    parser = MIME_TO_PARSER.get(mime_type)
    if not parser:
        raise ValueError(f"Unsupported file type: {mime_type}")

    if mime_type.startswith("image/"):
        return parser(file_bytes, filename)  # type: ignore[call-arg]
    return parser(file_bytes)


def format_slides_for_prompt(slides: list[ParsedSlide]) -> str:
    """
    Convert parsed slides into the labeled text block that goes into
    the {slide_content} variable in the prompt.
    Skips image blobs (handled separately via vision).
    """
    lines: list[str] = []
    for slide in slides:
        if not slide.has_content:
            lines.append(f"--- {slide.label}: [SKIPPED — no substantial content] ---\n")
            continue

        # Don't dump raw base64 into the text prompt
        if slide.text.startswith("[IMAGE_B64:"):
            lines.append(f"--- {slide.label}: [IMAGE — analyzed via vision] ---\n")
            continue

        lines.append(f"--- {slide.label} ---")
        lines.append(slide.text)
        lines.append("")  # blank line between slides

    return "\n".join(lines)