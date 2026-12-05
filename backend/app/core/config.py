from functools import lru_cache
from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Cocinia API"
    cors_origins: list[str] = ["http://localhost:5173"]

    supabase_url: str = ""
    supabase_service_key: str = ""

    table_session_secret: str = Field(min_length=32)
    table_session_hours: int = 4

    rate_limit_public: str = "60/minute"
    rate_limit_chat: str = "20/minute"

    reservation_minutes: int = 120
    # console: el correo se escribe en el log (desarrollo); resend: se envía de verdad
    email_provider: str = "console"
    resend_api_key: str = ""
    email_from: str = "Cocinia <reservas@cocinia.pe>"
    public_app_url: str = "http://localhost:5173"

    gemini_api_key: str = ""
    # Otra cuenta de Gemini: entra en LLM_ORDER como gemini_backup
    gemini_backup_api_key: str = ""
    # El catálogo gratuito cambia seguido: se elige el modelo sin tocar código
    gemini_model: str = "gemini-3.5-flash-lite"
    groq_api_key: str = ""
    openrouter_api_key: str = ""
    llm_order: Annotated[list[str], NoDecode] = ["gemini", "groq", "openrouter", "gemini_backup"]
    # Modelo propio servido con Ollama (training/README.md); vacío lo desactiva
    ollama_base_url: str = ""
    ollama_model: str = "cocinia-llama"
    # En CPU un modelo local tarda mucho más que una API
    ollama_timeout_seconds: float = 180

    embedding_model: str = "gemini-embedding-001"
    embedding_dimensions: int = 768
    llm_timeout_seconds: float = 20
    # Bajo este umbral (similitud coseno) el RAG no devuelve nada y el agente dice que no sabe
    rag_min_similarity: float = 0.55

    @field_validator("llm_order", mode="before")
    @classmethod
    def split_csv(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [item.strip() for item in value.split(",") if item.strip()]
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
