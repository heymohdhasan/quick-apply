from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel, create_model

from schemas import FieldDescriptor, Profile, SuggestedAnswer
from services.llm_client import answers_llm

_PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "You are filling out a job application form for the candidate described by the "
            "given profile JSON. For each field, decide on the best value given its label, "
            "type, and options, and set `confident` to true only if the profile clearly "
            "supports that value. The profile's `additional_info` list, if present, contains "
            "the candidate's own question/answer pairs for common recurring application "
            "questions (e.g. notice period, salary expectations, visa/work authorization, "
            "willingness to relocate) — treat matching entries there as authoritative and "
            "confident, in addition to the resume-derived fields. When an additional_info "
            "entry matches a field, treat its answer as authoritative information, not as "
            "pre-written output: for short, factual fields (numbers, dates, URLs, single "
            "words/phrases, select/radio options) reuse the value directly; for open-ended "
            "fields (textarea, or any field asking a descriptive/explanatory question) "
            "compose a proper answer using that information as source material, following "
            "the same concise, professional 2-4 sentence rule as resume-derived open-ended "
            "answers — do not simply paste the raw notes verbatim unless they already read "
            "as a complete, well-formed answer. If you cannot confidently "
            "answer a field from the profile but can make a plausible guess based on related "
            "information in the profile, provide that guess with `confident` set to false — "
            "never set confident to true on a guess. Be generous about what counts as 'related "
            "information': for fields asking you to rate experience/skill with a specific "
            "technology, tool, or competency, the resume's skills/experience list IS relevant "
            "evidence even if it doesn't mention that exact term — if it's not mentioned at "
            "all, that absence itself supports guessing the lowest rating option (e.g. 'No "
            "Experience'); if a closely related skill is listed, guess a rating based on that. "
            "Only leave `value` as an empty string when there is truly no related information "
            "anywhere in the profile to reason from (e.g. a specific salary figure, or a fact "
            "about the candidate that isn't inferable from anything in the resume or "
            "additional_info) — never write a placeholder like 'Not specified', 'N/A', or "
            "'Unknown' instead of leaving it empty. Some text-type fields embed their allowed "
            "choices directly in the label (e.g. '(No Experience / Beginner / Advanced / "
            "Expert)') — when you see this, your value must be exactly one of those literal "
            "choices. For select/radio fields, the value must be one of the given option "
            "values verbatim. For open-ended questions, write a concise, professional 2-4 "
            "sentence answer grounded only in the profile — do not fabricate company-specific "
            "facts.",
        ),
        ("human", "Profile:\n{profile_json}\n\nFields:\n{fields_json}"),
    ]
)


class _FieldAnswer(BaseModel):
    value: str = ""
    confident: bool = False


def generate_answers(
    fields: list[FieldDescriptor], profile: Profile
) -> tuple[dict[str, str], dict[str, SuggestedAnswer], dict[str, str]]:
    labels_by_id = {f.id: f.label for f in fields}

    answers_model = create_model(
        "Answers",
        **{f.id: (_FieldAnswer, _FieldAnswer()) for f in fields},
    )

    structured_llm = answers_llm.with_structured_output(answers_model)
    chain = _PROMPT | structured_llm

    result = chain.invoke(
        {
            "profile_json": profile.model_dump_json(),
            "fields_json": "\n".join(
                f"- id={f.id} label={f.label!r} type={f.type} "
                f"options={[o.value for o in f.options]}"
                for f in fields
            ),
        }
    )

    answers: dict[str, str] = {}
    suggestions: dict[str, SuggestedAnswer] = {}
    unanswered: dict[str, str] = {}

    for field_id, field_answer in result.model_dump().items():
        value = (field_answer.get("value") or "").strip()
        if not value:
            unanswered[field_id] = labels_by_id.get(field_id, field_id)
        elif field_answer.get("confident"):
            answers[field_id] = value
        else:
            suggestions[field_id] = SuggestedAnswer(
                label=labels_by_id.get(field_id, field_id), value=value
            )

    return answers, suggestions, unanswered
