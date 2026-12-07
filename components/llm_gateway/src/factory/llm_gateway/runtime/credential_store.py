"""One resolver for inference credentials: store → environment → none (#8).

The OS keychain is the home for keys on a developer machine; the environment
stays the CI/headless path. Every consumer asks ``resolve_credential`` so no
layer reads ``os.getenv`` for a key on its own. Values never appear in a
``repr``, a log line, or a status payload.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal, Protocol

from .inference_settings import config_dir

Source = Literal["keychain", "env", "none"]
_SERVICE = "companion-x"
_TIMEOUT_S = 10


class CredentialStore(Protocol):
    label: str

    def get(self, name: str) -> str | None: ...
    def set(self, name: str, value: str) -> None: ...
    def delete(self, name: str) -> None: ...


@dataclass(frozen=True, slots=True)
class ResolvedCredential:
    value: str = field(repr=False)
    source: Source


class MemoryCredentialStore:
    label = "memory"

    def __init__(self, values: dict[str, str] | None = None) -> None:
        self._values = dict(values or {})

    def get(self, name: str) -> str | None:
        return self._values.get(name)

    def set(self, name: str, value: str) -> None:
        self._values[name] = value

    def delete(self, name: str) -> None:
        self._values.pop(name, None)


class FileCredentialStore:
    """Owner-only (0600) JSON file: the documented fallback off macOS."""

    label = "an owner-only file"

    def __init__(self, path: Path) -> None:
        self._path = path

    def _read(self) -> dict[str, str]:
        try:
            data = json.loads(self._path.read_text())
        except (OSError, ValueError):
            return {}
        return {k: v for k, v in data.items() if isinstance(v, str)} if isinstance(data, dict) else {}

    def _write(self, data: dict[str, str]) -> None:
        self._path.parent.mkdir(parents=True, exist_ok=True)
        descriptor = os.open(self._path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(descriptor, "w") as handle:
            json.dump(data, handle)
        os.chmod(self._path, 0o600)

    def get(self, name: str) -> str | None:
        return self._read().get(name)

    def set(self, name: str, value: str) -> None:
        self._write({**self._read(), name: value})

    def delete(self, name: str) -> None:
        self._write({k: v for k, v in self._read().items() if k != name})


class MacKeychainStore:
    """macOS Keychain through the system ``security`` tool (no new dependency).

    The value is passed on argv for the instant the command runs, which is how
    ``security`` accepts it; it is never logged or echoed back.
    """

    label = "the macOS Keychain"

    def get(self, name: str) -> str | None:
        done = _security("find-generic-password", "-s", _SERVICE, "-a", name, "-w")
        return done.stdout.rstrip("\n") if done.returncode == 0 else None

    def set(self, name: str, value: str) -> None:
        done = _security("add-generic-password", "-U", "-s", _SERVICE, "-a", name, "-w", value)
        if done.returncode != 0:
            raise OSError("The macOS Keychain refused the write.")

    def delete(self, name: str) -> None:
        _security("delete-generic-password", "-s", _SERVICE, "-a", name)


def _security(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["security", *args], capture_output=True, text=True, timeout=_TIMEOUT_S, check=False,
    )


def default_store() -> CredentialStore:
    """Keychain on macOS, owner-only file elsewhere; ``COMPANION_X_CREDENTIAL_STORE`` overrides."""
    choice = os.getenv("COMPANION_X_CREDENTIAL_STORE", "").strip().lower()
    if choice == "file" or (choice != "keychain" and not (sys.platform == "darwin" and shutil.which("security"))):
        return FileCredentialStore(config_dir() / "credentials.json")
    return MacKeychainStore()


def resolve_credential(name: str, store: CredentialStore | None = None) -> ResolvedCredential:
    """Stored value first, then the environment, else an explicit ``none``."""
    try:
        stored = (store or default_store()).get(name)
    except (OSError, subprocess.SubprocessError):
        stored = None
    if stored and stored.strip():
        return ResolvedCredential(stored.strip(), "keychain")
    ambient = os.getenv(name, "").strip()
    return ResolvedCredential(ambient, "env") if ambient else ResolvedCredential("", "none")
