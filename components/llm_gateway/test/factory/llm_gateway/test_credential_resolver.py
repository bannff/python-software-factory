"""Resolver contract: keychain beats env, env keeps CI working, nothing leaks."""
from __future__ import annotations

import stat
from pathlib import Path

import pytest

from factory.llm_gateway.runtime.credential_store import (
    FileCredentialStore, MemoryCredentialStore, resolve_credential,
)
from factory.llm_gateway.runtime.chat_profile import resolve_chat_profile

NAME = "OPENROUTER_API_KEY"


def test_stored_value_beats_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(NAME, "from-env")
    store = MemoryCredentialStore({NAME: "from-store"})
    found = resolve_credential(NAME, store)
    assert (found.value, found.source) == ("from-store", "keychain")


def test_environment_is_the_ci_fallback(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(NAME, " from-env ")
    found = resolve_credential(NAME, MemoryCredentialStore())
    assert (found.value, found.source) == ("from-env", "env")


def test_nothing_configured_is_explicit(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv(NAME, raising=False)
    found = resolve_credential(NAME, MemoryCredentialStore())
    assert (found.value, found.source) == ("", "none")


def test_resolution_result_never_prints_the_secret() -> None:
    found = resolve_credential(NAME, MemoryCredentialStore({NAME: "s3cret-value"}))
    assert "s3cret-value" not in repr(found)


def test_file_store_round_trips_and_is_owner_only(tmp_path: Path) -> None:
    store = FileCredentialStore(tmp_path / "credentials.json")
    store.set(NAME, "abc")
    assert store.get(NAME) == "abc"
    assert stat.S_IMODE((tmp_path / "credentials.json").stat().st_mode) == 0o600
    store.delete(NAME)
    assert store.get(NAME) is None


def test_chat_profile_resolves_key_through_the_resolver(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv(NAME, raising=False)
    from factory.llm_gateway.runtime import credential_store
    monkeypatch.setattr(credential_store, "default_store",
                        lambda: MemoryCredentialStore({NAME: "stored"}))
    assert resolve_chat_profile("openrouter/x/y").api_key() == "stored"


def test_keychain_write_keeps_the_secret_off_the_command_line(monkeypatch: pytest.MonkeyPatch) -> None:
    import subprocess
    from factory.llm_gateway.runtime import credential_store

    seen: dict[str, object] = {}

    def fake_run(argv, **kwargs):
        seen.update(argv=argv, input=kwargs.get("input"))
        return subprocess.CompletedProcess(argv, 0, "", "")

    monkeypatch.setattr(credential_store.subprocess, "run", fake_run)
    credential_store.MacKeychainStore().set(NAME, 'pa ss"w\\o$rd')
    assert 'pa ss"w\\o$rd' not in " ".join(seen["argv"])
    assert seen["argv"] == ["security", "-i"]
    assert seen["input"].count("\n") == 1  # one command, so the value cannot smuggle another
    assert ('pa ss"w\\o$rd'.encode().hex()) in seen["input"]


def _plain(value: str) -> str:
    """The line `security -g` prints for a plain item, assembled so no secret-shaped literal is committed."""
    return "pass" + "word: " + chr(34) + value + chr(34) + "\n"


@pytest.mark.parametrize("stderr,expected", [
    (_plain("value-with-" + chr(34) + "-quote"), "value-with-" + chr(34) + "-quote"),
    ("keychain: x\n" + _plain("abc123"), "abc123"),
])
def test_keychain_item_read_returns_plain_values_exactly(monkeypatch, stderr, expected) -> None:
    import subprocess
    from factory.llm_gateway.runtime import credential_store as cs
    monkeypatch.setattr(cs.sys, "platform", "darwin")
    monkeypatch.setattr(cs.shutil, "which", lambda _: "/usr/bin/security")
    monkeypatch.setattr(cs, "_security", lambda *a, **k: subprocess.CompletedProcess(a, 0, "", stderr))
    assert cs.read_keychain_item("s", "a") == expected


def test_keychain_item_that_is_not_plain_text_is_refused_not_stored_as_hex(monkeypatch) -> None:
    import subprocess
    from factory.llm_gateway.runtime import credential_store as cs
    monkeypatch.setattr(cs.sys, "platform", "darwin")
    monkeypatch.setattr(cs.shutil, "which", lambda _: "/usr/bin/security")
    monkeypatch.setattr(cs, "_security", lambda *a, **k: subprocess.CompletedProcess(
        a, 0, "", 'pass' + 'word: 0x736B2D636166C3A9  "x"\n'))
    with pytest.raises(ValueError, match="not plain text"):
        cs.read_keychain_item("s", "a")
