"""Durable session transcript -> AG-UI row projection.

The session_history MCP consumer (``factory.agent.mcp.session_history``)
validates each row against ``HistoryMessage`` (extra=forbid): exactly
``id``/``role``/``content``/``tool_calls``/``tool_call_id``. This mirrors
``langchain_history.messages_to_agui`` against strands ``SessionMessage``
rows instead of LangChain message objects.
"""
from __future__ import annotations

import json
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from .strands_session_repository import SqlSessionRepository

_ROLES = ("user", "assistant", "system")
# Written by bases/api ag_ui_input.prefix_context, stored as part of the user turn.
_CANVAS_HEADER = "Canvas context (system-supplied, FE-pushed):"


def _blocks(content: Any) -> list[dict[str, Any]]:
    if isinstance(content, str):
        return [{"text": content}]
    if isinstance(content, list):
        return [part for part in content if isinstance(part, dict)]
    return []


def _text(parts: list[dict[str, Any]]) -> str:
    return "\n".join(str(p["text"]) for p in parts if isinstance(p.get("text"), str))


def _user_text(text: str) -> str:
    """Drop the FE canvas-context preamble; it is not something the user typed."""
    if not text.startswith(_CANVAS_HEADER):
        return text
    return text.partition("\n\n")[2]


def _result_text(result: dict[str, Any]) -> str:
    parts = result.get("content")
    out = [str(p["text"]) if "text" in p else json.dumps(p.get("json"), default=str)
           for p in _blocks(parts) if "text" in p or "json" in p]
    return "\n".join(out)


def _tool_call(use: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(use.get("toolUseId", "")), "type": "function",
        "function": {
            "name": str(use.get("name", "")),
            "arguments": json.dumps(use.get("input", {}), separators=(",", ":"),
                                    default=str),
        },
    }


def _rows(message_id: str, message: dict[str, Any]) -> list[dict[str, Any]]:
    role = str(message.get("role", ""))
    if role not in _ROLES:
        return []
    parts = _blocks(message.get("content"))
    text = _text(parts)
    if role == "user":
        text = _user_text(text)
    rows: list[dict[str, Any]] = []
    calls = [_tool_call(p["toolUse"]) for p in parts
             if isinstance(p.get("toolUse"), dict)] if role == "assistant" else []
    if text or calls:
        rows.append({"id": message_id, "role": role, "content": text,
                     "tool_calls": calls, "tool_call_id": None})
    for n, part in enumerate(p["toolResult"] for p in parts
                             if isinstance(p.get("toolResult"), dict)):
        rows.append({"id": f"{message_id}-tool-{n}", "role": "tool",
                     "content": _result_text(part), "tool_calls": [],
                     "tool_call_id": str(part.get("toolUseId", ""))})
    return rows


def session_messages_to_agui(
    repo: "SqlSessionRepository", session_id: str,
) -> list[dict[str, Any]]:
    """Project the session's durable messages into AG-UI rows.

    Session keys are ``{agent_id}-{thread_id}`` and each session stores
    one agent row keyed by the persona id — its transcript IS the thread.
    Strands stores Anthropic-style content blocks (``text``/``toolUse``/
    ``toolResult``); results arrive inside user messages and become
    ``tool`` rows here.
    """
    agent_ids = repo.agent_ids_for(session_id)
    if not agent_ids:
        return []
    return [row for msg in repo.list_messages(session_id, agent_ids[0])
            for row in _rows(str(msg.message_id), msg.to_message())]


__all__ = ["session_messages_to_agui"]
