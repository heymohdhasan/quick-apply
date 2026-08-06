from typing import Literal, Optional

from pydantic import BaseModel


class Link(BaseModel):
    label: str
    url: str


class Experience(BaseModel):
    title: str
    company: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    current: bool = False
    description: Optional[str] = None


class Education(BaseModel):
    school: str
    degree: Optional[str] = None
    field: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None


class Certification(BaseModel):
    name: str
    issuer: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None


class Project(BaseModel):
    name: str
    description: Optional[str] = None
    url: Optional[str] = None


class AdditionalInfoEntry(BaseModel):
    question: str
    answer: str


class Profile(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    links: list[Link] = []
    summary: Optional[str] = None
    experience: list[Experience] = []
    education: list[Education] = []
    certifications: list[Certification] = []
    projects: list[Project] = []
    skills: list[str] = []
    raw_resume_text: Optional[str] = None
    additional_info: list[AdditionalInfoEntry] = []


class ParseResumeResponse(BaseModel):
    profile: Profile


class FieldOption(BaseModel):
    value: str
    label: str


class FieldDescriptor(BaseModel):
    id: str
    label: str
    type: Literal[
        "text", "email", "tel", "number", "textarea", "select",
        "checkbox", "radio", "contenteditable", "date", "file",
    ]
    options: list[FieldOption] = []
    current_value: Optional[str] = None
    required: bool = False
    placeholder: Optional[str] = None


class GenerateAnswersRequest(BaseModel):
    fields: list[FieldDescriptor]
    profile: Profile


class SuggestedAnswer(BaseModel):
    label: str
    value: str


class GenerateAnswersResponse(BaseModel):
    answers: dict[str, str]
    suggestions: dict[str, SuggestedAnswer]
    unanswered: dict[str, str] = {}
