"""Choose inference and keep its credential: the logic behind Settings → Model (#8).

Covers the providers a newcomer can finish alone: OpenRouter (key + model),
Ollama (endpoint + model) and one named OpenAI-compatible endpoint (endpoint
+ key + model). Bedrock stays on the environment path.
"""
from __future__ import annotations

from collections.abc import Callable
from typing import Literal

from pydantic import Field

from ..mcp.contracts.base import OutputModel
from .chat_catalog import configured_chat_model_id
from .credential_store import (
    CredentialStore, MacKeychainStore, default_store, read_keychain_item, resolve_credential,
)
from .inference_settings import InferenceSettings, saved_or_env
from .openai_compat_policy import credential_clean_profile_name, profile_env_stem, validate_base_url

Provider = Literal["openrouter", "ollama", "openai-compat"]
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
    compat_profile: str = Field(default="", max_length=32)
    compat_base_url: str = Field(default="", max_length=512)
    compat_model: str = Field(default="", max_length=512)
    keychain_import: bool = False
    store: str = Field(max_length=64)


def status(*, store: CredentialStore | None = None, settings: InferenceSettings | None = None) -> InferenceStatus:
    active = store or default_store()
    saved = (settings or InferenceSettings.at()).read()
    keys = {**_KEY_ENV, **({"openai-compat": _compat_key_env(saved["compat_profile"])} if saved.get("compat_profile") else {})}
    return InferenceStatus(
        chat_model=_chat_model(settings),
        credentials=[
            CredentialStatus(provider=provider, env_name=env, source=resolve_credential(env, active).source)
            for provider, env in keys.items()
        ],
        compat_profile=saved.get("compat_profile", ""),
        compat_base_url=saved.get("compat_base_url", ""),
        compat_model=saved.get("compat_model", ""),
        ollama_base_url=(settings.read().get("ollama_base_url") if settings else None)
        or saved_or_env("ollama_base_url", "OLLAMA_BASE_URL") or _DEFAULT_OLLAMA,
        keychain_import=isinstance(active, MacKeychainStore),
        store=active.label,
    )


def configure(
    provider: Provider, model: str, api_key: str | None, base_url: str | None,
    profile: str | None = None, *, store: CredentialStore | None = None, settings: InferenceSettings | None = None,
) -> InferenceStatus:
    """Validate everything first, then write; a refusal changes nothing."""
    active, target = store or default_store(), settings or InferenceSettings.at()
    model = model.strip()
    if not model:
        raise ValueError("A model id is required.")
    compat = provider == "openai-compat"
    name = _profile_name(profile) if compat else ""
    key_env = _compat_key_env(name) if compat else _KEY_ENV.get(provider)
    new_key = _clean_key(api_key)
    if key_env and not new_key and resolve_credential(key_env, active).source == "none":
        raise ValueError(f"An API key is required for {provider}.")
    if compat and not (base_url or "").strip():
        raise ValueError("An endpoint is required for an OpenAI-compatible provider.")
    endpoint = _endpoint(base_url) if provider in ("ollama", "openai-compat") and base_url else None
    if key_env and new_key:
        active.set(key_env, new_key)
    if compat:
        target.save(chat_model=f"openai-compat/{name}", compat_profile=name,
                    compat_base_url=endpoint, compat_model=model)
    else:
        target.save(chat_model=f"{provider}/{model}", **({"ollama_base_url": endpoint} if endpoint else {}))
    return status(store=active, settings=target)


def clear_key(provider: Provider, profile: str | None = None, *, store: CredentialStore | None = None) -> InferenceStatus:
    active = store or default_store()
    key_env = _compat_key_env(_profile_name(profile)) if provider == "openai-compat" else _KEY_ENV.get(provider)
    if key_env:
        active.delete(key_env)
    return status(store=active)


def import_key(
    provider: Provider, service: str, account: str, profile: str | None = None,
    *, store: CredentialStore | None = None, reader: Callable[[str, str], str | None] = read_keychain_item,
) -> InferenceStatus:
    """Copy a key the person already keeps in their Keychain under names they gave.

    The value goes straight into our own store and is never returned. Nothing is
    written unless the item is found and storable.
    """
    active = store or default_store()
    key_env = _compat_key_env(_profile_name(profile)) if provider == "openai-compat" else _KEY_ENV.get(provider)
    if not key_env:
        raise ValueError("That provider does not use an API key.")
    names = (service.strip(), account.strip())
    if not all(names) or any(len(n) > 256 or not n.isprintable() for n in names):
        raise ValueError("Give the Keychain item's service and account names.")
    found = reader(*names)
    if found is None:
        raise ValueError("No Keychain item with that service and account was found, or access was denied.")
    active.set(key_env, _clean_key(found))
    return status(store=active)


_MAX_KEY = 1000  # `security -i` reads one bounded line; a longer key would be stored cut off


def _clean_key(value: str | None) -> str:
    """Refuse what the keychain cannot store faithfully, before anything is written."""
    key = (value or "").strip()
    if len(key) > _MAX_KEY or not (key.isascii() and key.isprintable() and " " not in key):
        raise ValueError(f"That API key cannot be stored: use plain characters, at most {_MAX_KEY}.")
    return key


def _profile_name(value: str | None) -> str:
    name = (value or "").strip()
    if not credential_clean_profile_name(name):
        raise ValueError("Name the provider with lowercase letters, digits and dashes (for example: opencode).")
    return name


def _compat_key_env(name: str) -> str:
    return f"{profile_env_stem(name)}_API_KEY"


def _endpoint(value: str) -> str:
    try:
        return validate_base_url(value.strip())
    except (OSError, ValueError) as exc:
        raise ValueError("That endpoint is not allowed: use http://localhost or an allowlisted https URL.") from exc


def _chat_model(settings: InferenceSettings | None) -> str:
    if settings is not None:
        return settings.read().get("chat_model") or configured_chat_model_id()
    return configured_chat_model_id()
