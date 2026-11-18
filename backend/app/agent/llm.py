from dataclasses import dataclass
from typing import Any

from openai import AsyncOpenAI

from app.core.config import Settings


class LLMUnavailableError(Exception):
    pass


@dataclass(frozen=True)
class Provider:
    name: str
    base_url: str
    api_key: str
    model: str


# Verifica modelos vigentes antes de cada demo: los catálogos gratuitos cambian.
_CATALOG = {
    "gemini": ("https://generativelanguage.googleapis.com/v1beta/openai/", "gemini-2.5-flash"),
    "groq": ("https://api.groq.com/openai/v1", "openai/gpt-oss-120b"),
    "openrouter": ("https://openrouter.ai/api/v1", "openrouter/free"),
}


def build_providers(settings: Settings) -> list[Provider]:
    keys = {
        "gemini": settings.gemini_api_key,
        "groq": settings.groq_api_key,
        "openrouter": settings.openrouter_api_key,
    }
    return [
        Provider(name, _CATALOG[name][0], keys[name], _CATALOG[name][1])
        for name in settings.llm_order
        if name in _CATALOG and keys.get(name)
    ]


class LLMClient:
    def __init__(self, providers: list[Provider], settings: Settings) -> None:
        self._providers = providers
        self._settings = settings

    async def chat(self, messages: list[dict[str, Any]], tools: list[dict[str, Any]] | None = None):
        last_error: Exception | None = None
        for provider in self._providers:
            client = AsyncOpenAI(base_url=provider.base_url, api_key=provider.api_key)
            extra = {"tools": tools} if tools else {}
            try:
                return await client.chat.completions.create(
                    model=provider.model, messages=messages, **extra
                )
            except Exception as exc:  # noqa: BLE001 - cualquier fallo pasa al siguiente proveedor
                last_error = exc
        raise LLMUnavailableError from last_error

    async def embed(self, texts: list[str]) -> list[list[float]]:
        gemini = next((p for p in self._providers if p.name == "gemini"), None)
        if gemini is None:
            raise LLMUnavailableError("Se requiere Gemini para embeddings")
        client = AsyncOpenAI(base_url=gemini.base_url, api_key=gemini.api_key)
        response = await client.embeddings.create(
            model=self._settings.embedding_model,
            input=texts,
            dimensions=self._settings.embedding_dimensions,
        )
        return [item.embedding for item in response.data]
