from langchain_openai import ChatOpenAI
from langchain_groq import ChatGroq

from config import settings

if settings.openai_api_key:
    parse_llm = ChatOpenAI(model=settings.model_parse, api_key=settings.openai_api_key)
    answers_llm = ChatOpenAI(model=settings.model_answers, api_key=settings.openai_api_key)
elif settings.groq_api_key:
    parse_llm = ChatGroq(model=settings.model_parse_groq, api_key=settings.groq_api_key)
    answers_llm = ChatGroq(model=settings.model_answers_groq, api_key=settings.groq_api_key)
else:
    raise RuntimeError("Set either OPENAI_API_KEY or GROQ_API_KEY in your .env")
