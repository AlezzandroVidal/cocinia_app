import httpx
import pytest
from openai import BadRequestError, RateLimitError

from app.agent.llm.client import LLMClient, LLMUnavailableError, Provider, build_providers
from app.core.config import Settings

REQUEST = httpx.Request("POST", "http://llm")


def error(cls, status):
    return cls("fallo", response=httpx.Response(status, request=REQUEST), body=None)


class FakeCompletions:
    def __init__(self, outcome):
        self.outcome = outcome

    async def create(self, **_):
        if isinstance(self.outcome, Exception):
            raise self.outcome
        return self.outcome


def client_with(*outcomes):
    providers = [Provider(f"p{i}", "http://x", "k", "m") for i in range(len(outcomes))]
    llm = LLMClient(providers, Settings(_env_file=None))
    for provider, outcome in zip(providers, outcomes, strict=True):
        llm._clients[provider.name].chat.completions = FakeCompletions(outcome)
    return llm


async def test_rate_limit_fails_over_to_next_provider():
    provider, stream = await client_with(error(RateLimitError, 429), "stream-ok").stream([])
    assert (provider.name, stream) == ("p1", "stream-ok")


async def test_bad_request_is_not_hidden_by_failover():
    with pytest.raises(BadRequestError):
        await client_with(error(BadRequestError, 400), "stream-ok").stream([])


async def test_all_providers_down_is_unavailable():
    with pytest.raises(LLMUnavailableError):
        await client_with(error(RateLimitError, 429)).stream([])


def test_only_providers_with_key_in_order(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "g")
    monkeypatch.setenv("LLM_ORDER", "gemini,groq")
    assert [p.name for p in build_providers(Settings(_env_file=None))] == ["groq"]


def test_ollama_needs_url_and_uses_its_own_timeout(monkeypatch):
    monkeypatch.setenv("LLM_ORDER", "ollama,groq")
    monkeypatch.setenv("GROQ_API_KEY", "g")
    assert [p.name for p in build_providers(Settings(_env_file=None))] == ["groq"]
    monkeypatch.setenv("OLLAMA_BASE_URL", "http://localhost:11434/v1")
    monkeypatch.setenv("OLLAMA_MODEL", "cocinia-llama")
    settings = Settings(_env_file=None)
    ollama, groq = build_providers(settings)
    assert (ollama.name, ollama.model, ollama.base_url) == (
        "ollama",
        "cocinia-llama",
        "http://localhost:11434/v1",
    )
    llm = LLMClient([ollama, groq], settings)
    assert llm._clients["ollama"].timeout == settings.ollama_timeout_seconds
    assert llm._clients["groq"].timeout == settings.llm_timeout_seconds
    assert llm.primary == "ollama"


def test_gemini_model_comes_from_settings(monkeypatch):
    monkeypatch.setenv("LLM_ORDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "g")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-nuevo")
    [gemini] = build_providers(Settings(_env_file=None))
    assert gemini.model == "gemini-nuevo"


def test_gemini_backup_is_another_gemini_account(monkeypatch):
    monkeypatch.setenv("LLM_ORDER", "gemini,gemini_backup")
    monkeypatch.setenv("GEMINI_API_KEY", "g1")
    monkeypatch.setenv("GEMINI_BACKUP_API_KEY", "g2")
    main, backup = build_providers(Settings(_env_file=None))
    assert (backup.name, backup.api_key, backup.base_url) == ("gemini_backup", "g2", main.base_url)
    assert backup.model == main.model


async def test_embeddings_fail_over_to_the_backup_gemini_account():
    settings = Settings(_env_file=None)
    providers = [Provider(n, "http://x", "k", "m") for n in ("gemini", "groq", "gemini_backup")]
    llm = LLMClient(providers, settings)
    vectors = type("R", (), {"data": [type("E", (), {"embedding": [0.1]})()]})()
    llm._clients["gemini"].embeddings = FakeCompletions(error(RateLimitError, 429))
    llm._clients["gemini_backup"].embeddings = FakeCompletions(vectors)
    assert await llm.embed(["hola"]) == [[0.1]]
