from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    openai_api_key: str = ""
    groq_api_key: str = ""
    model_parse: str = "gpt-4o-mini"
    model_answers: str = "gpt-4o-mini"
    model_parse_groq: str = "llama-3.3-70b-versatile"
    model_answers_groq: str = "llama-3.3-70b-versatile"


settings = Settings()
