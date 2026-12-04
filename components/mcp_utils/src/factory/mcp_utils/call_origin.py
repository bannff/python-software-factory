"""Who started a tool call: a workflow run, an agent turn, or a direct client.

Dashboards poll through plain MCP calls with no run, session or agent in the
envelope, so ``direct`` is what lets Timeline hide that polling by default.
"""
from __future__ import annotations

from typing import Literal

CallOrigin = Literal["workflow", "agent", "direct"]


def call_origin(*, run_id: object = None, session_id: object = None,
                agent_id: object = None) -> CallOrigin:
    """Classify one call from the envelope fields its instrumentation already reads."""
    if run_id:
        return "workflow"
    if session_id or agent_id:
        return "agent"
    return "direct"


__all__ = ["CallOrigin", "call_origin"]
