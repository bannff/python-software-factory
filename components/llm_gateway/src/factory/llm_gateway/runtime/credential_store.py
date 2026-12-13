"""One resolver for inference credentials: store → environment → none (#8).

The OS keychain is the home for keys on a developer machine; the environment
stays the CI/headless path. Every consumer asks ``resolve_credential`` so no
layer reads ``os.getenv`` for a key on its own. Values never appear in a
``repr``, a log line, or a status payload.
"""
from __future__ import annotations

import json
import os
import shlex
import shutil
import subprocess
import sys
import tempfile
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
        # Only a missing file is empty: treating a damaged one as empty would let
        # the next write drop every other stored key.
        try:
            data = json.loads(self._path.read_text())
        except FileNotFoundError:
            return {}
        except ValueError:
            data = None
        if not isinstance(data, dict):
            raise OSError("The credential file is damaged; repair or remove it.")
        return {k: v for k, v in data.items() if isinstance(v, str)}

    def _write(self, data: dict[str, str]) -> None:
        self._path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        descriptor, temporary = tempfile.mkstemp(dir=self._path.parent)  # created 0600
        try:
            with os.fdopen(descriptor, "w") as handle:
                json.dump(data, handle)
            os.replace(temporary, self._path)
        finally:
            Path(temporary).unlink(missing_ok=True)

    def get(self, name: str) -> str | None:
        return self._read().get(name)

    def set(self, name: str, value: str) -> None:
        self._write({**self._read(), name: value})

    def delete(self, name: str) -> None:
        self._write({k: v for k, v in self._read().items() if k != name})


class MacKeychainStore:
    """macOS Keychain through the system ``security`` tool (no new dependency).

    The value travels hex-encoded on the tool's stdin (``security -i``), never
    on argv where any local process could read it with ``ps``; it is never
    logged or echoed back.
    """

    label = "the macOS Keychain"

    def get(self, name: str) -> str | None:
        done = _security("find-generic-password", "-s", _SERVICE, "-a", name, "-w")
        return done.stdout.rstrip("\n") if done.returncode == 0 else None

    def set(self, name: str, value: str) -> None:
        command = f"add-generic-password -U -s {_SERVICE} -a {shlex.quote(name)} -X {value.encode().hex()}\n"
        done = _security("-i", stdin=command)
        if done.returncode != 0:
            raise OSError("The macOS Keychain refused the write.")

    def delete(self, name: str) -> None:
        _security("delete-generic-password", "-s", _SERVICE, "-a", name)


def _security(*args: str, stdin: str | None = None) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["security", *args], input=stdin, capture_output=True, text=True, timeout=_TIMEOUT_S, check=False,
    )


def read_keychain_item(service: str, account: str) -> str | None:
    """One item the person named, from their Keychain; None if absent or access is denied.

    Only for an explicit import: the names are not secret, the value is returned to
    the caller and never logged. macOS asks the person to allow the read. ``-g`` is
    used because ``-w`` silently prints hex for non-plain items, which would be
    indistinguishable from a real hex key; ``-g`` marks that form with ``0x``.
    """
    if not (sys.platform == "darwin" and shutil.which("security")):
        return None
    done = _security("find-generic-password", "-s", service, "-a", account, "-g")
    if done.returncode != 0:
        return None
    line = next((ln for ln in done.stderr.splitlines() if ln.startswith("password: ")), "")
    if not line.startswith('password: "'):
        raise ValueError("That Keychain item is not plain text, so it cannot be imported.")
    return line[len('password: "'):line.rindex('"')]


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
