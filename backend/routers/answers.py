from fastapi import APIRouter, HTTPException

from schemas import GenerateAnswersRequest, GenerateAnswersResponse
from services.answer_generator import generate_answers

router = APIRouter(prefix="/api")


@router.post("/generate-answers", response_model=GenerateAnswersResponse)
async def generate_answers_endpoint(req: GenerateAnswersRequest):
    if not req.fields:
        raise HTTPException(400, "No fields provided")

    try:
        answers, suggestions, unanswered = generate_answers(req.fields, req.profile)
    except Exception as e:
        raise HTTPException(502, f"Answer generation failed: {e}")

    return GenerateAnswersResponse(
        answers=answers, suggestions=suggestions, unanswered=unanswered
    )
