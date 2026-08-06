# Slice 4: Backend generate-answers endpoint (LangChain)

**Status: ✅ Completed** — tested against the real parsed profile with a mix of simple, radio, open-ended, and unanswerable fields: name/email mapped correctly, the open-ended question got a coherent grounded answer with no fabricated facts, the radio field returned the option value verbatim, and the unanswerable "Desired salary" field was correctly omitted rather than guessed.

## Goal
Given `{fields, profile}`, return `{answers: {field_id: value}}` via an LLM call. Verified with hand-crafted JSON via curl — no extension involved yet.

## Files
- `backend/schemas.py` (extend)
- `backend/services/answer_generator.py`
- `backend/routers/answers.py`
- `backend/main.py` (wire router)

## Steps
1. `schemas.py`: add `FieldOption{value,label}`, `FieldDescriptor{id,label,type,options=[],current_value,required=False,placeholder}`, `GenerateAnswersRequest{fields: list[FieldDescriptor], profile: Profile}`, `GenerateAnswersResponse{answers: dict[str,str]}`.
2. `answer_generator.py`: `generate_answers(fields, profile) -> dict[str,str]`:
   - Dynamically build a Pydantic model via `pydantic.create_model("Answers", **{f.id: (Optional[str], "") for f in fields})` — one field per incoming field id, so the schema exactly matches the request's fields.
   - Prompt (via `ChatPromptTemplate`): system message — "You are filling out a job application form for the candidate described by the given profile JSON. For each field, output the best value given its label/type/options. If a field cannot be confidently answered from the profile, output an empty string. For select/radio fields, output one of the given option values verbatim. For open-ended questions, write a concise professional 2-4 sentence answer grounded only in the profile — do not fabricate company-specific facts." Human message: serialized `{profile, fields}` JSON.
   - `llm.with_structured_output(AnswersModel)`, invoke, `.model_dump()`, return.
3. `routers/answers.py`: `POST /api/generate-answers` — 400 if `fields` empty; call `generate_answers`; catch LLM/HTTP errors → 502 with message; strip empty-string values before returning `GenerateAnswersResponse`.
4. Wire `answers.router` into `main.py`.

## Verify
```bash
curl -X POST http://localhost:8000/api/generate-answers \
  -H "Content-Type: application/json" \
  -d '{
    "fields": [
      {"id":"f1","label":"First Name","type":"text"},
      {"id":"f2","label":"Email","type":"email"},
      {"id":"f3","label":"Why do you want to work here?","type":"textarea"},
      {"id":"f4","label":"Are you authorized to work in this country?","type":"radio","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]}
    ],
    "profile": { "...": "paste a real parsed profile from Slice 1 here" }
  }' | python -m json.tool
```
Confirm: name/email map correctly, the open-ended question gets a coherent grounded answer (no fabricated company facts), the radio field returns exactly `"yes"` or `"no"` (verbatim option value), and try a field the profile can't answer (e.g. "Desired salary") to confirm it's omitted rather than guessed.
