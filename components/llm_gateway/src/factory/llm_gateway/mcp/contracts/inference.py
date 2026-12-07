"""Strict contracts for the Settings → Model tools (#8)."""
from __future__ import annotations

from typing import Literal

from pydantic import Field

from .base import StrictModel


class ConfigureInferenceInput(StrictModel):
    provider: Literal["openrouter", "ollama"]
    model: str = Field(min_length=1, max_length=512, pattern=r"^\S+$")
    api_key: str | None = Field(default=None, max_length=4096, repr=False)
    base_url: str | None = Field(default=None, max_length=512)


class ClearKeyInput(StrictModel):
    provider: Literal["openrouter", "ollama"]
