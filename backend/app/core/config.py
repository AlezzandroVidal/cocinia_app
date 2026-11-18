from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Cocinia API"
    cors_origins: list[str] = ["http://localhost:5173"]

    supabase_url: str = ""
    supabase_service_key: str = ""

    gemini_api_key: str = ""
    groq_api_key: str = ""
    openrouter_api_key: str = ""
    llm_order: list[str] = ["groq", "gemini", "openrouter"]

    embedding_model: str = "gemini-embedding-001"
    embedding_dimensions: int = 768


@lru_cache
def get_settings() -> Settings:
    return Settings()
