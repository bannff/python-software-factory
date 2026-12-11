"""Map LLM-provider HTTP failures to actionable user-facing messages.

A blanket "Chat is temporarily unavailable" hides the one thing the user
can act on: a 402 from the provider means credits are exhausted, and no
amount of retrying fixes that. OpenRouter (via langchain-openai) raises
``openai.APIStatusError`` subclasses carrying ``.status_code``.
"""
from __future__ import annotations

import logging

from ..models import ErrorEvent

logger = logging.getLogger(__name__)

_GENERIC = "Chat is temporarily unavailable. Please retry."

_CREDIT = (
    "LLM provider credits exhausted — top up your account "
    "(openrouter.ai/credits) and try again."
)
_AUTH = (
    "LLM provider authentication failed — check the configured API key "
    "for the chat model."
)
_NO_MODEL = (
    "No chat model configured yet: set COMPANION_X_CHAT_MODEL "
    "(or an openai-compat profile)"
)
_RATE = (
    "LLM provider rate limit reached — wait a moment and try again."
)
_UNREACHABLE = (
    "Could not reach the model endpoint — check that it is running, then try again."
)
# openai's connection errors by name (not a hard dependency here); ollama raises the builtin.
_CONNECTION_ERRORS = {"APIConnectionError", "APITimeoutError", "ConnectError", "ConnectionError"}


def _cause(exc: Exception) -> Exception:
    """The provider's own error: Strands wraps it in ``EventLoopException``."""
    return getattr(exc, "original_exception", exc)


def provider_error_message(exc: Exception) -> str:
    """Return a user-facing message, specific when the status code is known."""
    from factory.llm_gateway.interface import AgentCredentialError
    exc = _cause(exc)
    if isinstance(exc, AgentCredentialError):
        return _NO_MODEL
    status = getattr(exc, "status_code", None)
    if status == 402:
        return _CREDIT
    if status in (401, 403):
        return _AUTH
    if status == 429:
        return _RATE
    if type(exc).__name__ in _CONNECTION_ERRORS:
        return _UNREACHABLE
    return _GENERIC


def log_stream_failure(exc: Exception) -> None:
    """Log the underlying provider failure (status first when present)."""
    exc = _cause(exc)
    status = getattr(exc, "status_code", None)
    if status is not None:
        logger.warning(
            "chat stream failed status_code=%s error_type=%s: %s",
            status, type(exc).__name__, exc,
        )
    else:
        logger.warning(
            "chat stream failed error_type=%s: %s", type(exc).__name__, exc,
        )


def failed_event(exc: Exception) -> ErrorEvent:
    """Log a failed turn and describe it for the person waiting on it."""
    log_stream_failure(exc)
    return ErrorEvent(message=provider_error_message(exc))


__all__ = ["failed_event", "provider_error_message", "log_stream_failure"]
