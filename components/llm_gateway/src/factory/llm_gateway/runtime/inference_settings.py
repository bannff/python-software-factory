"""Non-secret per-machine inference choices, kept outside the repository (#8).

The repo ships defaults and a template; the choice a person makes in Settings
lives in their user config directory. A saved value leads the environment, and
a missing or corrupt file simply defers to the environment.
"""
from __future__ import annotations

import json
import os
from dataclasses import dataclass
from pathlib import Path

_KEYS = ("chat_model", "ollama_base_url", "compat_profile", "compat_base_url", "compat_model")


def config_dir() -> Path:
    override = os.getenv("COMPANION_X_CONFIG_DIR", "").strip()
    return Path(override) if override else Path.home() / ".config" / "companion-x"


@dataclass(frozen=True, slots=True)
class InferenceSettings:
    path: Path

    @classmethod
    def at(cls, path: Path | None = None) -> "InferenceSettings":
        override = os.getenv("COMPANION_X_INFERENCE_SETTINGS", "").strip()
        return cls(path or (Path(override) if override else config_dir() / "inference.json"))

    def read(self) -> dict[str, str]:
        try:
            data = json.loads(self.path.read_text())
        except (OSError, ValueError):
            return {}
        if not isinstance(data, dict):
            return {}
        return {k: v.strip() for k, v in data.items() if k in _KEYS and isinstance(v, str) and v.strip()}

    def save(self, **changes: str | None) -> None:
        merged = {**self.read(), **{k: v for k, v in changes.items() if k in _KEYS}}
        cleaned = {k: v for k, v in merged.items() if v}
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.path.write_text(json.dumps(cleaned, indent=2))


def saved_or_env(key: str, env_name: str) -> str:
    """The saved machine choice, else the environment value ('' when neither)."""
    return InferenceSettings.at().read().get(key) or os.getenv(env_name, "").strip()
