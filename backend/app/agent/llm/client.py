"""Cliente LLM · Habla con varios proveedores compatibles con OpenAI.

Si uno falla (cuota, caída) pasa al siguiente: failover. Embeddings siempre con Gemini."""

from collections.abc import AsyncIterator
from dataclasses import dataclass
from functools import lru_cache
from operator import attrgetter
from typing import Any

from openai import (
    APIConnectionError,
    APITimeoutError,
    AsyncOpenAI,
    AuthenticationError,
    InternalServerError,
    NotFoundError,
    PermissionDeniedError,
    RateLimitError,
)

from app.core.config import Settings, get_settings


class LLMUnavailableError(Exception):
    pass


# Fallos del proveedor (cuota, caída, clave o modelo): se pasa al siguiente.
# Un BadRequest es un error nuestro y no se oculta con failover.
PROVIDER_ERRORS = (
    APIConnectionError,
    APITimeoutError,
    RateLimitError,
    InternalServerError,
    AuthenticationError,
    PermissionDeniedError,
    NotFoundError,
)

GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"
GEMINI = frozenset({"gemini", "gemini_backup"})

# Verifica modelos vigentes antes de cada demo: los catálogos gratuitos cambian.
_CATALOG = {
    # El modelo de Gemini sale de GEMINI_MODEL
    "gemini": (GEMINI_URL, ""),
    "gemini_backup": (GEMINI_URL, ""),
    "groq": ("https://api.groq.com/openai/v1", "openai/gpt-oss-120b"),
    "openrouter": ("https://openrouter.ai/api/v1", "openrouter/free"),
}


@dataclass(frozen=True)
class Provider:
    name: str
    base_url: str
    api_key: str
    model: str
    timeout: float | None = None


def _ollama(settings: Settings) -> Provider:
    # Ollama no valida la clave, pero el cliente de OpenAI exige una
    return Provider(
        "ollama",
        settings.ollama_base_url,
        "ollama",
        settings.ollama_model,
        settings.ollama_timeout_seconds,
    )


def build_providers(settings: Settings) -> list[Provider]:
    """Lista de proveedores configurados, en el orden de LLM_ORDER."""
    keys = {
        "gemini": settings.gemini_api_key,
        "gemini_backup": settings.gemini_backup_api_key,
        "groq": settings.groq_api_key,
        "openrouter": settings.openrouter_api_key,
    }
    providers = []
    for name in settings.llm_order:
        if name == "ollama" and settings.ollama_base_url:
            providers.append(_ollama(settings))
        elif name in _CATALOG and keys.get(name):
            model = settings.gemini_model if name in GEMINI else _CATALOG[name][1]
            providers.append(Provider(name, _CATALOG[name][0], keys[name], model))
    return providers


class LLMClient:
    def __init__(self, providers: list[Provider], settings: Settings) -> None:
        self._providers = providers
        self._settings = settings
        self._clients = {
            p.name: AsyncOpenAI(
                base_url=p.base_url,
                api_key=p.api_key,
                timeout=p.timeout or settings.llm_timeout_seconds,
                max_retries=0,
            )
            for p in providers
        }

    @property
    def primary(self) -> str | None:
        """Nombre del primer proveedor disponible."""
        return self._providers[0].name if self._providers else None

    @property
    def model(self) -> str | None:
        """Modelo del primer proveedor disponible."""
        return self._providers[0].model if self._providers else None

    async def stream(
        self, messages: list[dict[str, Any]], tools: list[dict[str, Any]] | None = None
    ) -> tuple[Provider, AsyncIterator[Any]]:
        """Pide una respuesta en streaming, con failover entre proveedores."""
        for provider in self._providers:
            extra = {"tools": tools} if tools else {}
            try:
                stream = await self._clients[provider.name].chat.completions.create(
                    model=provider.model, messages=messages, stream=True, **extra
                )
            except PROVIDER_ERRORS:
                continue
            return provider, stream
        raise LLMUnavailableError

    async def _gemini(self, call: str, error: str, **kwargs: Any) -> Any:
        """Visión y embeddings solo con Gemini: prueba cada cuenta configurada."""
        accounts = [p for p in self._providers if p.name in GEMINI]
        if not accounts:
            raise LLMUnavailableError(f"Se requiere Gemini para {error}")
        for provider in accounts:
            api = attrgetter(call)(self._clients[provider.name])
            try:
                return await api.create(**kwargs)
            except PROVIDER_ERRORS:
                continue
        raise LLMUnavailableError(f"Gemini no respondió para {error}")

    async def describe_image(self, prompt: str, data_url: str) -> str:
        """Describe una imagen con Gemini, el proveedor con visión."""
        content = [
            {"type": "text", "text": prompt},
            {"type": "image_url", "image_url": {"url": data_url}},
        ]
        response = await self._gemini(
            "chat.completions",
            "leer imágenes",
            model=self._settings.gemini_model,
            messages=[{"role": "user", "content": content}],
        )
        return response.choices[0].message.content or ""

    async def embed(self, texts: list[str]) -> list[list[float]]:
        """RAG · Convierte textos en vectores de 768 dimensiones con Gemini."""
        response = await self._gemini(
            "embeddings",
            "embeddings",
            model=self._settings.embedding_model,
            input=texts,
            # 768 debe coincidir con la columna vector(768) de knowledge_chunks
            dimensions=self._settings.embedding_dimensions,
        )
        return [item.embedding for item in response.data]


@lru_cache
def get_llm() -> LLMClient:
    """Cliente LLM compartido por toda la app."""
    settings = get_settings()
    return LLMClient(build_providers(settings), settings)
