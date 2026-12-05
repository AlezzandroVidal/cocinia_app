import pytest

from app.core.config import Settings


def test_llm_order_accepts_comma_separated_env(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("LLM_ORDER", "gemini, groq")
    assert Settings(_env_file=None).llm_order == ["gemini", "groq"]


def test_llm_order_default():
    assert Settings(_env_file=None).llm_order == ["gemini", "groq", "openrouter", "gemini_backup"]
