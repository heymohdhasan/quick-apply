from langchain_openai import ChatOpenAI

from config import settings

parse_llm = ChatOpenAI(model=settings.model_parse, api_key=settings.openai_api_key)
answers_llm = ChatOpenAI(model=settings.model_answers, api_key=settings.openai_api_key)
