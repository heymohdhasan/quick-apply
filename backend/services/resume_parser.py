from langchain_core.prompts import ChatPromptTemplate

from schemas import Profile
from services.llm_client import parse_llm

_PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "Extract structured resume data from the resume text provided by the user, "
            "including contact info, summary, work experience, education, certifications, "
            "projects, and skills. "
            "Only use information explicitly present in the text. "
            "If a field is not present, omit it or leave it empty. Do not invent information.",
        ),
        ("human", "{raw_text}"),
    ]
)

_structured_llm = parse_llm.with_structured_output(Profile)
_chain = _PROMPT | _structured_llm


def parse_resume_text(raw_text: str) -> Profile:
    return _chain.invoke({"raw_text": raw_text})
