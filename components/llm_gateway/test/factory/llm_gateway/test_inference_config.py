"""Panel-facing configure/status/clear: pure logic behind the MCP tools."""
from __future__ import annotations

from pathlib import Path

import pytest

from factory.llm_gateway.runtime.credential_store import MemoryCredentialStore
from factory.llm_gateway.runtime.inference_config import (
    clear_key, configure, status,
)
from factory.llm_gateway.runtime.inference_settings import InferenceSettings

SECRET = "sk-or-very-secret"


@pytest.fixture
def world(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    monkeypatch.delenv("COMPANION_X_CHAT_MODEL", raising=False)
    return MemoryCredentialStore(), InferenceSettings(tmp_path / "inference.json")


def test_openrouter_needs_a_key_somewhere(world) -> None:
    store, settings = world
    with pytest.raises(ValueError, match="API key"):
        configure("openrouter", "openai/gpt-4o", None, None, store=store, settings=settings)
    assert settings.read() == {}


def test_configure_stores_key_and_choice_and_never_echoes_it(world) -> None:
    store, settings = world
    result = configure("openrouter", "openai/gpt-4o", SECRET, None, store=store, settings=settings)
    assert store.get("OPENROUTER_API_KEY") == SECRET
    assert settings.read()["chat_model"] == "openrouter/openai/gpt-4o"
    assert result.chat_model == "openrouter/openai/gpt-4o"
    assert SECRET not in result.model_dump_json()


def test_reconfigure_without_key_keeps_existing_key(world) -> None:
    store, settings = world
    configure("openrouter", "a/b", SECRET, None, store=store, settings=settings)
    configure("openrouter", "c/d", None, None, store=store, settings=settings)
    assert store.get("OPENROUTER_API_KEY") == SECRET
    assert settings.read()["chat_model"] == "openrouter/c/d"


def test_ollama_needs_no_key_and_validates_endpoint(world) -> None:
    store, settings = world
    configure("ollama", "llama3", None, "http://localhost:11434", store=store, settings=settings)
    assert settings.read() == {"chat_model": "ollama/llama3", "ollama_base_url": "http://localhost:11434"}
    with pytest.raises(ValueError, match="endpoint"):
        configure("ollama", "llama3", None, "ftp://evil", store=store, settings=settings)


def test_status_reports_source_not_value(world, monkeypatch: pytest.MonkeyPatch) -> None:
    store, settings = world
    assert status(store=store, settings=settings).credentials[0].source == "none"
    monkeypatch.setenv("OPENROUTER_API_KEY", SECRET)
    assert status(store=store, settings=settings).credentials[0].source == "env"
    store.set("OPENROUTER_API_KEY", SECRET)
    shown = status(store=store, settings=settings)
    assert shown.credentials[0].source == "keychain" and SECRET not in shown.model_dump_json()


def test_clear_key_removes_only_the_stored_copy(world, monkeypatch: pytest.MonkeyPatch) -> None:
    store, settings = world
    store.set("OPENROUTER_API_KEY", SECRET)
    monkeypatch.setenv("OPENROUTER_API_KEY", "ci-key")
    assert clear_key("openrouter", store=store).credentials[0].source == "env"
