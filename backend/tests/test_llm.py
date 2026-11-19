import httpx
import pytest
from openai import BadRequestError, RateLimitError

from app.agent.llm import LLMClient, LLMUnavailableError, Provider, build_providers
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
