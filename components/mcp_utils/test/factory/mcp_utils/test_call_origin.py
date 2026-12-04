"""Timeline can tell agent and workflow calls from direct (dashboard) reads."""
from __future__ import annotations

import asyncio

import pytest
from factory.mcp_utils import event_bus
from factory.mcp_utils.call_origin import call_origin
from factory.mcp_utils.context import reset_envelope, set_envelope
from factory.mcp_utils.runtime.native_v2_instrumentation import invoke_native_tool
from factory.mcp_utils.tool_event_stream import _normalize_event


@pytest.mark.parametrize(("fields", "expected"), [
    ({}, "direct"),
    ({"session_id": "thread-1"}, "agent"),
    ({"agent_id": "agent-1"}, "agent"),
    ({"run_id": "run-1", "session_id": "thread-1"}, "workflow"),
])
def test_call_origin_classifies_the_envelope(fields, expected):
    assert call_origin(**fields) == expected


@pytest.mark.parametrize(("envelope", "expected"), [
    ({"principal_id": "owner"}, "direct"),
    ({"principal_id": "owner", "session_id": "thread-1"}, "agent"),
    ({"principal_id": "owner", "run_id": "run-1"}, "workflow"),
])
def test_native_tool_events_carry_origin(monkeypatch, envelope, expected):
    events: list[dict] = []
    monkeypatch.setattr(event_bus, "publish", events.append)
    token = set_envelope(envelope)
    try:
        asyncio.run(invoke_native_tool("demo", "demo_read", lambda: {"ok": True}, {}))
    finally:
        reset_envelope(token)
    assert [event["origin"] for event in events] == [expected, expected]


def test_stream_passes_origin_through_from_history():
    event = _normalize_event({"tool_name": "ml_get_capabilities", "brick_name": "machine_learning", "origin": "direct"})
    assert event is not None and event["origin"] == "direct"
