"""Choose inference and keep its credential: the logic behind Settings → Model (#8).

First cut covers the two providers a newcomer can finish alone: OpenRouter
(key + model) and Ollama (endpoint + model). Bedrock and custom
OpenAI-compatible endpoints stay on the environment path.
"""
from __future__ import annotations

from typing import Literal

from pydantic import Field

from ..mcp.contracts.base import OutputModel
from .chat_catalog import configured_chat_model_id
from .credential_store import CredentialStore, default_store, resolve_credential
from .inference_settings import InferenceSettings, saved_or_env
from .openai_compat_policy import validate_base_url

Provider = Literal["openrouter", "ollama"]
_KEY_ENV: dict[str, str] = {"openrouter": "OPENROUTER_API_KEY"}
_DEFAULT_OLLAMA = "http://localhost:11434"


class CredentialStatus(OutputModel):
    provider: str = Field(max_length=64)
    env_name: str = Field(max_length=128)
    source: Literal["keychain", "env", "none"]


class InferenceStatus(OutputModel):
    chat_model: str = Field(max_length=512)
    credentials: list[CredentialStatus]
    ollama_base_url: str = Field(max_length=512)
    store: str = Field(max_length=64)


def status(*, store: CredentialStore | None = None, settings: InferenceSettings | None = None) -> InferenceStatus:
    active = store or default_store()
    return InferenceStatus(
        chat_model=_chat_model(settings),
        credentials=[
            CredentialStatus(provider=provider, env_name=env, source=resolve_credential(env, active).source)
            for provider, env in _KEY_ENV.items()
        ],
        ollama_base_url=(settings.read().get("ollama_base_url") if settings else None)
        or saved_or_env("ollama_base_url", "OLLAMA_BASE_URL") or _DEFAULT_OLLAMA,
        store=active.label,
    )


def configure(
    provider: Provider, model: str, api_key: str | None, base_url: str | None,
    *, store: CredentialStore | None = None, settings: InferenceSettings | None = None,
) -> InferenceStatus:
    """Validate everything first, then write; a refusal changes nothing."""
    active, target = store or default_store(), settings or InferenceSettings.at()
    model = model.strip()
    if not model:
        raise ValueError("A model id is required.")
    key_env = _KEY_ENV.get(provider)
    new_key = (api_key or "").strip()
    if key_env and not new_key and resolve_credential(key_env, active).source == "none":
        raise ValueError(f"An API key is required for {provider}.")
    endpoint = _endpoint(base_url) if provider == "ollama" and base_url else None
    if key_env and new_key:
        active.set(key_env, new_key)
    target.save(chat_model=f"{provider}/{model}", **({"ollama_base_url": endpoint} if endpoint else {}))
    return status(store=active, settings=target)


def clear_key(provider: Provider, *, store: CredentialStore | None = None) -> InferenceStatus:
    active = store or default_store()
    if key_env := _KEY_ENV.get(provider):
        active.delete(key_env)
    return status(store=active)


def _endpoint(value: str) -> str:
    try:
        return validate_base_url(value.strip())
    except (OSError, ValueError) as exc:
        raise ValueError("That endpoint is not allowed: use http://localhost or an allowlisted https URL.") from exc


def _chat_model(settings: InferenceSettings | None) -> str:
    if settings is not None:
        return settings.read().get("chat_model") or configured_chat_model_id()
    return configured_chat_model_id()
