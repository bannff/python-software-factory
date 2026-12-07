"""Saved machine choices lead the environment; the environment is the fallback."""
from __future__ import annotations

from pathlib import Path

import pytest

from factory.llm_gateway.interface import configured_chat_model_id
from factory.llm_gateway.runtime.inference_settings import InferenceSettings


@pytest.fixture
def settings_path(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    path = tmp_path / "inference.json"
    monkeypatch.setenv("COMPANION_X_INFERENCE_SETTINGS", str(path))
    return path


def test_saved_choice_leads_env(settings_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("COMPANION_X_CHAT_MODEL", "ollama/from-env")
    InferenceSettings.at(settings_path).save(chat_model="openrouter/a/b")
    assert configured_chat_model_id() == "openrouter/a/b"


def test_env_applies_when_nothing_saved(settings_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("COMPANION_X_CHAT_MODEL", "ollama/from-env")
    assert configured_chat_model_id() == "ollama/from-env"


def test_corrupt_file_is_ignored_not_fatal(settings_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    settings_path.write_text("{ nope")
    monkeypatch.setenv("COMPANION_X_CHAT_MODEL", "ollama/x")
    assert configured_chat_model_id() == "ollama/x"
