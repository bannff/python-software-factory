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


def test_openai_compat_saves_choice_and_resolves_through_the_normal_profile_path(
    world, monkeypatch: pytest.MonkeyPatch,
) -> None:
    from factory.llm_gateway.runtime import credential_store
    from factory.llm_gateway.runtime.chat_profile import resolve_chat_profile

    store, settings = world
    monkeypatch.setenv("COMPANION_X_INFERENCE_SETTINGS", str(settings.path))
    monkeypatch.delenv("COMPANION_X_OPENAI_COMPAT_PROFILES", raising=False)
    monkeypatch.delenv("OPENCODE_API_KEY", raising=False)
    monkeypatch.setattr(credential_store, "default_store", lambda: store)
    result = configure("openai-compat", "big-pickle", SECRET, "http://localhost:4096/v1",
                       "opencode", store=store, settings=settings)
    assert store.get("OPENCODE_API_KEY") == SECRET
    assert (result.chat_model, result.compat_profile, result.compat_model) == (
        "openai-compat/opencode", "opencode", "big-pickle")
    assert SECRET not in result.model_dump_json()
    profile = resolve_chat_profile(result.chat_model)
    assert (profile.model, profile.base_url, profile.api_key()) == (
        "big-pickle", "http://localhost:4096/v1", SECRET)


@pytest.mark.parametrize("profile,base_url,key", [
    ("Not Clean", "http://localhost:1/v1", SECRET),   # profile name
    ("opencode", None, SECRET),                       # endpoint required
    ("opencode", "http://localhost:1/v1", None),      # key required
    ("opencode", "https://not-allowlisted.example/v1", SECRET),  # remote needs the operator allowlist
])
def test_openai_compat_refusals_change_nothing(world, monkeypatch, profile, base_url, key) -> None:
    store, settings = world
    monkeypatch.delenv("OPENCODE_API_KEY", raising=False)
    with pytest.raises(ValueError):
        configure("openai-compat", "m", key, base_url, profile, store=store, settings=settings)
    assert settings.read() == {} and store.get("OPENCODE_API_KEY") is None


def test_clear_openai_compat_key_only_touches_that_profile(world) -> None:
    store, _ = world
    store.set("OPENCODE_API_KEY", SECRET)
    store.set("OPENROUTER_API_KEY", "other")
    clear_key("openai-compat", "opencode", store=store)
    assert (store.get("OPENCODE_API_KEY"), store.get("OPENROUTER_API_KEY")) == (None, "other")


@pytest.mark.parametrize("bad", ["k" * 1001, "pässword", "two words", "line\nbreak"])
def test_keys_the_keychain_cannot_hold_faithfully_are_refused_before_any_write(world, bad) -> None:
    store, settings = world
    with pytest.raises(ValueError, match="cannot be stored"):
        configure("openrouter", "a/b", bad, None, store=store, settings=settings)
    assert settings.read() == {} and store.get("OPENROUTER_API_KEY") is None


def test_import_copies_a_named_keychain_item_without_returning_it(world) -> None:
    from factory.llm_gateway.runtime.inference_config import import_key
    store, _ = world
    asked: list[tuple[str, str]] = []
    result = import_key("openrouter", " openrouter ", "me", store=store,
                        reader=lambda service, account: asked.append((service, account)) or SECRET)
    assert asked == [("openrouter", "me")]
    assert store.get("OPENROUTER_API_KEY") == SECRET and SECRET not in result.model_dump_json()


def test_import_for_a_compat_profile_uses_that_profiles_key_name(world) -> None:
    from factory.llm_gateway.runtime.inference_config import import_key
    store, _ = world
    import_key("openai-compat", "opencode", "me", "opencode", store=store, reader=lambda *_: SECRET)
    assert store.get("OPENCODE_API_KEY") == SECRET


@pytest.mark.parametrize("service,account,found", [
    ("s", "a", None),            # absent or denied
    ("", "a", SECRET),           # names required
    ("s", "a", "two words"),     # not storable faithfully
])
def test_import_refusals_write_nothing(world, service, account, found) -> None:
    from factory.llm_gateway.runtime.inference_config import import_key
    store, _ = world
    with pytest.raises(ValueError):
        import_key("openrouter", service, account, store=store, reader=lambda *_: found)
    assert store.get("OPENROUTER_API_KEY") is None
