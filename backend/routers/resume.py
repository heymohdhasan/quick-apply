from fastapi import APIRouter, HTTPException, UploadFile, File

from schemas import ParseResumeResponse
from services.resume_extractor import UnsupportedFileType, extract_text
from services.resume_parser import parse_resume_text

router = APIRouter(prefix="/api")

_ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


@router.post("/parse-resume", response_model=ParseResumeResponse)
async def parse_resume(file: UploadFile = File(...)):
    if file.content_type not in _ALLOWED_CONTENT_TYPES:
        raise HTTPException(400, "Unsupported file type")

    raw_bytes = await file.read()

    try:
        text = extract_text(raw_bytes, file.filename)
    except UnsupportedFileType:
        raise HTTPException(400, "Could not read file")

    if not text.strip():
        raise HTTPException(422, "No text could be extracted from resume")

    profile = parse_resume_text(text)
    profile.raw_resume_text = text
    return ParseResumeResponse(profile=profile)
