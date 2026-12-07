"""Only agent and workflow calls project a ToolInvocation; dashboard reads do not.

A dashboard polls plain MCP calls with no run, session or agent in the
envelope. Projecting each one made the Graph page grow itself by a node per read.
"""
from __future__ import annotations

import os
from unittest.mock import MagicMock, patch

import pytest

from factory.mcp_server.runtime import graph_sink

ENVELOPES = {
    "direct": (None, "principal-1", None, None),
    "agent session": ("session-1", "principal-1", None, None),
    "agent id": (None, None, "agent-1", None),
    "workflow run": (None, None, None, "run-1"),
}


def _materialize(envelope: tuple) -> MagicMock:
    queue = MagicMock()
    graph_sink._graph_runtime = {"sentinel": True}
    try:
        with patch.dict(os.environ, {"TELEMETRY_GRAPH_SINK": "true"}), \
             patch.object(graph_sink, "_read_envelope", return_value=envelope), \
             patch.object(graph_sink, "_ensure_drain_thread"), \
             patch.object(graph_sink, "_SINK_QUEUE", queue):
            graph_sink.materialize("graph", "graph_find_entities", success=True, latency_ms=1.0)
    finally:
        graph_sink._graph_runtime = None
    return queue


def test_direct_calls_are_not_projected():
    _materialize(ENVELOPES["direct"]).put.assert_not_called()


@pytest.mark.parametrize("name", ["agent session", "agent id", "workflow run"])
def test_agent_and_workflow_calls_are_projected(name):
    _materialize(ENVELOPES[name]).put.assert_called_once()
