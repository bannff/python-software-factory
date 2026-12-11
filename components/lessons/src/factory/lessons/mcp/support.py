"""Ambient identity and Session verification for Lessons MCP."""
from __future__ import annotations

import asyncio
from typing import Any
from uuid import uuid4

from factory.mcp_utils.interface import (
    TypedToolFailure, call_origin, get_envelope, get_service,
)


def owner_authority(explicit: dict[str, Any] | None) -> tuple[str, str, dict[str, Any]]:
    """Resolve ambient owner authority while preserving supplied session context."""
    ambient = get_envelope()
    supplied = dict(explicit or {})
    if isinstance(ambient, dict) and ambient:
        context = {**supplied, **{key: value for key, value in ambient.items()
                                  if value is not None}}
    else:
        context = supplied
    tenant, owner = context.get("tenant_id"), context.get("principal_id")
    if not all(isinstance(item, str) and item for item in (tenant, owner)):
        raise TypedToolFailure("lesson_owner_context_required")
    return tenant, owner, context


def authority(explicit: dict[str, Any] | None) -> tuple[str, str, str, dict[str, Any]]:
    """Resolve owner plus active thread for lesson creation."""
    tenant, owner, context = owner_authority(explicit)
    # A thread id (t_...) keys resolve_thread; a session id (s_...) never matches it,
    # so a caller sending both must be resolved by its thread.
    thread = context.get("thread_id") or context.get("session_id")
    if not isinstance(thread, str) or not thread:
        raise TypedToolFailure("lesson_owner_context_required")
    return tenant, owner, thread, context


async def _resolve_session(thread_id: str, context: dict[str, Any]) -> dict | None:
    factory = get_service("tool_invoker_for_caller")
    invoke = factory("lessons") if callable(factory) else None
    if not callable(invoke):
        raise TypedToolFailure("lesson_session_unavailable")
    raw = await asyncio.to_thread(
        invoke, {"brick_name": "session", "tool_name": "resolve_thread"},
        arguments={"thread_id": thread_id, "envelope": context},
        # Fresh key per check: a constant key replayed with a different envelope
        # shape is rejected as an idempotency conflict and read as not-found.
        idempotency_key=f"lessons-session:{thread_id}:{uuid4().hex}", envelope=context,
    )
    structured = raw.get("result", {}).get("structured_content") if isinstance(raw, dict) else None
    structured = structured if isinstance(structured, dict) else {}
    data = structured.get("data") if structured.get("ok") else None
    session = data.get("session") if isinstance(data, dict) else None
    if isinstance(session, dict):
        return session
    if "session_not_found" in str(structured.get("error")):
        return None
    # A failed lookup is not "no saved chat": it must not open the curation path.
    raise TypedToolFailure("lesson_session_unavailable")


def _refuse_archived(session: dict) -> None:
    # SessionRecord has no state field; an archived session is the restricted one.
    if session.get("archived_at") is not None:
        raise TypedToolFailure("lesson_session_restricted")


async def verify_session(thread_id: str, context: dict[str, Any]) -> None:
    """Require a saved, active chat: lesson creation is attributed to one."""
    session = await _resolve_session(thread_id, context)
    if session is None:
        raise TypedToolFailure("lesson_session_not_found")
    _refuse_archived(session)


def _owner_acting_directly() -> bool:
    """The dashboard, never an agent or workflow: those carry the owner's identity too."""
    envelope = get_envelope() or {}
    if not (envelope.get("tenant_id") and envelope.get("principal_id")):
        return False
    return call_origin(
        run_id=envelope.get("workflow_run_id") or envelope.get("run_id"),
        session_id=envelope.get("session_id"), agent_id=envelope.get("agent_id"),
    ) == "direct"


async def curation_authority(explicit: dict[str, Any] | None) -> tuple[str, str]:
    """The owner curates with no saved chat; every other caller still needs one."""
    if not _owner_acting_directly():
        tenant, owner, thread, context = authority(explicit)
        await verify_session(thread, context)
        return tenant, owner
    tenant, owner, context = owner_authority(explicit)
    # Every supplied id is checked, so a second made-up one cannot hide an archived chat.
    for key in ("thread_id", "session_id"):
        thread = context.get(key)
        if isinstance(thread, str) and thread:
            session = await _resolve_session(thread, context)
            if session is not None:
                _refuse_archived(session)
    return tenant, owner


__all__ = ["authority", "curation_authority", "owner_authority", "verify_session"]
