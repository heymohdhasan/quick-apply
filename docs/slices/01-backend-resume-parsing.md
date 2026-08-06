# Slice 1: Backend resume parsing (LangChain) + Profile schema

**Status: ✅ Completed** — verified end-to-end against a real resume PDF; `certifications` and `projects` fields were added to `Profile` after the initial test showed those resume sections were being dropped.

## Goal
Given an uploaded PDF/DOCX resume, return a structured `Profile` JSON via a FastAPI endpoint. No extension involved yet — verified purely via `curl`.

## Files
- `backend/requirements.txt`
- `backend/.env.example`
- `backend/config.py`
- `backend/schemas.py`
- `backend/services/resume_extractor.py`
- `backend/services/llm_client.py`
- `backend/services/resume_parser.py`
- `backend/routers/resume.py`
- `backend/main.py`

## Steps
1. `requirements.txt`: `fastapi`, `uvicorn[standard]`, `python-multipart`, `pydantic-settings`, `pdfplumber`, `python-docx`, `langchain`, `langchain-openai`.
2. `config.py`: `Settings(BaseSettings)` with `openai_api_key`, `model_parse="gpt-4o-mini"`, `model_answers="gpt-4o-mini"`; reads `backend/.env`.
3. `schemas.py`: `Link`, `Experience`, `Education`, `Profile` Pydantic models; `ParseResumeResponse{profile: Profile}`.
4. `resume_extractor.py`: `extract_text(file_bytes, filename) -> str` — pdfplumber for `.pdf`, python-docx for `.docx`; raise `UnsupportedFileType` otherwise. In-memory only (`io.BytesIO`), nothing written to disk.
5. `llm_client.py`: module-level `ChatOpenAI(model=settings.model_parse, api_key=settings.openai_api_key)` (and a second instance for `model_answers`, used in Slice 4).
6. `resume_parser.py`: `parse_resume_text(raw_text) -> Profile` — `ChatPromptTemplate` (system: "extract structured resume data from the resume text below; don't invent info not present"; human: `{raw_text}`) piped into `llm.with_structured_output(Profile)`; invoke and return.
7. `routers/resume.py`: `POST /api/parse-resume` (multipart `file: UploadFile`) — validate content-type, read bytes, extract text (400 on unsupported type, 422 on empty text), call `parse_resume_text`, set `profile.raw_resume_text = text`, return `ParseResumeResponse`.
8. `main.py`: FastAPI app, `CORSMiddleware(allow_origins=["*"])`, include `resume.router`, `GET /health`.

## Verify
```bash
cd backend && cp .env.example .env   # fill in OPENAI_API_KEY
uvicorn main:app --reload --port 8000
curl -F file=@/path/to/your/resume.pdf http://localhost:8000/api/parse-resume | python -m json.tool
```
Manually confirm the returned JSON's name/email/phone/experience/education/skills match your real resume exactly — no invented entries, nothing missing.
