"""Strict contracts for the Settings → Model tools (#8)."""
from __future__ import annotations

from typing import Literal

from pydantic import Field

from .base import StrictModel


class ConfigureInferenceInput(StrictModel):
    provider: Literal["openrouter", "ollama", "openai-compat"]
    model: str = Field(min_length=1, max_length=512, pattern=r"^\S+$")
    api_key: str | None = Field(default=None, max_length=4096, repr=False)  # tighter, friendlier check in configure()
    base_url: str | None = Field(default=None, max_length=512)
    profile: str | None = Field(default=None, max_length=32)


class ClearKeyInput(StrictModel):
    provider: Literal["openrouter", "ollama", "openai-compat"]
    profile: str | None = Field(default=None, max_length=32)


class ImportKeyInput(StrictModel):
    provider: Literal["openrouter", "openai-compat"]
    service: str = Field(min_length=1, max_length=256)
    account: str = Field(min_length=1, max_length=256)
    profile: str | None = Field(default=None, max_length=32)
