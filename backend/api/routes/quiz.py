"""
api/routes/quiz.py — POST /api/generate-quiz

Accepts multipart/form-data with one or more files.
Returns QuizResponse JSON.
"""

from fastapi import APIRouter, UploadFile, File
from fastapi.responses import JSONResponse

from models.schemas import QuizResponse
from services.quiz_service import generate_quiz

router = APIRouter()


@router.post(
    "/generate-quiz",
    response_model=QuizResponse,
    summary="Generate a quiz from uploaded study material",
    description=(
        "Upload one or more PDF, PPT, PPTX, or image files. "
        "Returns a quiz with 10–20 questions and a key concepts panel."
    ),
)
async def generate_quiz_endpoint(
    files: list[UploadFile] = File(..., description="Study material files (PDF, PPT, PPTX, JPG, PNG, WEBP)"),
) -> QuizResponse:
    return await generate_quiz(files)


@router.get("/health", summary="Health check")
async def health():
    return {"status": "ok"}