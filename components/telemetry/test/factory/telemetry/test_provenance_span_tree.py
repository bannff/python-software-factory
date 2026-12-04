"""Span-tree projection writes typed agent/model/tool/eval spans as a connected graph."""
from __future__ import annotations

import asyncio
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Iterator

import pytest

from factory.graph.runtime.runtime import GraphRuntime
from factory.graph.server import create_mcp_server
from factory.mcp_utils.interface import get_service, set_service
from factory.telemetry.runtime.provenance_models import (
    AuthenticatedTelemetryContext, MappingActivationRecord, MaterializationMapping,
    TelemetryIngestBatch, TelemetryIngestItem, TelemetryMaterialize,
)
from factory.telemetry.runtime.provenance_runtime import TelemetryProvenanceRuntime
from factory.telemetry.runtime.provenance_span_tree import span_kind
from factory.telemetry.runtime.provenance_store import JsonProvenanceStore

TURN, AGENT, CYCLE, TOOL, MODEL, POLL, HOP = (
    "6" * 16, "1" * 16, "2" * 16, "3" * 16, "4" * 16, "5" * 16, "7" * 16,
)
CONTEXT = AuthenticatedTelemetryContext(
    tenant_id="t", producer_id="p", principal_id="u",
    visibility="internal", source_namespace="ns",
)


@pytest.mark.parametrize(("name", "attributes", "kind"), [
    ("invoke_agent chat-agent", {"gen_ai.operation.name": "invoke_agent"}, "AgentRun"),
    ("invoke_swarm", {}, "AgentRun"),
    ("execute_event_loop_cycle", {}, "AgentCycle"),
    ("chat", {"gen_ai.operation.name": "chat"}, "ModelCall"),
    ("execute_tool calculator", {"gen_ai.tool.name": "calculator"}, "ToolCall"),
    ("brick.tool.agent.chat_stream", {"brick.name": "agent", "tool.name": "chat_stream"}, "ChatTurn"),
    ("mcp.tool", {"brick.name": "evals", "tool.name": "evals_evaluate"}, "EvalRun"),
    # UI reads and MCP proxy hops are not agent activity.
    ("mcp.tool", {"brick.name": "evals", "tool.name": "evals_list_runs"}, None),
    ("mcp.tool", {"brick.name": "agent", "tool.name": "agent_get_views"}, None),
    ("brick.tool.agent.reason", {"brick.name": "agent", "tool.name": "reason"}, "ChatTurn"),
    ("mcp.tool", {"brick.name": "agent", "tool.name": "invoke_swarm_async"}, "AgentRun"),
    ("tools/call call_brick_tool", {"mcp.method.name": "tools/call",
     "gen_ai.operation.name": "execute_tool", "gen_ai.tool.name": "call_brick_tool"}, None),
    ("mcp.tool", {"brick.name": "mcp_server", "tool.name": "call_brick_tool"}, None),
    ("tools/call", {}, None),
])
def test_span_kind(name: str, attributes: dict, kind: str | None) -> None:
    assert span_kind(name, attributes) == kind


def _span(
    trace: str, span_id: str, parent: str | None, name: str, **attributes: Any,
) -> TelemetryIngestItem:
    return TelemetryIngestItem(
        source_id=f"span:{trace}:{span_id}:0", canonical_payload={"name": name},
        trace_id=trace, span_id=span_id, parent_span_id=parent,
        signal="span", attributes=attributes,
    )


@contextmanager
def _graph_invoker(tool: Any) -> Iterator[None]:
    previous = get_service("tool_invoker_envelope"), get_service("tool_invoker")
    set_service("tool_invoker_envelope", None)
    set_service("tool_invoker", lambda _name, **kwargs: tool(**kwargs))
    try:
        yield
    finally:
        set_service("tool_invoker_envelope", previous[0])
        set_service("tool_invoker", previous[1])


@pytest.mark.parametrize("children_first", [False, True])
def test_agent_trace_becomes_typed_tree_and_polling_is_skipped(
    tmp_path, children_first: bool,
) -> None:
    # Graph writes replay by attempt key, so each case needs its own trace.
    trace = ("b" if children_first else "a") * 32
    runtime = TelemetryProvenanceRuntime(
        JsonProvenanceStore(tmp_path / "p.sqlite3"), target_resolver=lambda t: t.version,
    )
    runtime.activate_mapping(MappingActivationRecord(
        registry_version="1", activated_at=datetime.now(timezone.utc), edges=(),
        mappings=(MaterializationMapping(
            mapping_id="tree", version="1", accepted_signals=("span",),
            target_brick="graph", target_capability="graph_write_relationship",
            target_version="1", max_fan_out=1, projection="span_tree",
        ),),
    ))
    items = [
        # The AG-UI chat turn is a root MCP-style span that parents the Strands spans.
        _span(trace, TURN, None, "brick.tool.agent.chat_stream", run_id="run-7",
              **{"brick.name": "agent", "tool.name": "chat_stream"}),
        _span(trace, AGENT, TURN, "invoke_agent a",
              **{"gen_ai.operation.name": "invoke_agent", "gen_ai.agent.name": "helper-36359c3d-e923-49d7-b862-07840b5d2a8c",
                 "gen_ai.input.messages": "secret"}),
        _span(trace, CYCLE, AGENT, "execute_event_loop_cycle"),
        _span(trace, MODEL, CYCLE, "chat", **{"gen_ai.operation.name": "chat", "gen_ai.request.model": "m1"}),
        _span(trace, TOOL, CYCLE, "execute_tool calc", **{"gen_ai.tool.name": "calc"}),
        _span(trace, POLL, None, "mcp.tool", **{"brick.name": "graph", "tool.name": "graph_list"}),
        _span(trace, HOP, TOOL, "mcp.tool", **{"brick.name": "graph", "tool.name": "graph_find"}),
    ]
    accepted = runtime.ingest(TelemetryIngestBatch(batch_id="b", items=items), CONTEXT)
    refs = [outcome.telemetry_ref for outcome in accepted.outcomes]
    if children_first:  # spans end, and so export, before their parents
        refs.reverse()
    graph_runtime = GraphRuntime({"default_backend": "networkx"})
    tool = asyncio.run(create_mcp_server(graph_runtime).get_tool("graph_write_relationship")).fn

    with _graph_invoker(tool):
        result = runtime.materialize(
            TelemetryMaterialize(telemetry_ids=refs, mappings=[("tree", "1")]), CONTEXT,
        )

    assert result.materialized == len(items)
    graph = graph_runtime.get_graph("networkx")._get_graph()
    nodes = {node: (data.get("type"), data.get("name")) for node, data in graph.nodes(data=True)}
    assert nodes == {
        f"trace:ns:{trace}": ("Trace", None),
        f"span:ns:{trace}:{TURN}": ("ChatTurn", "Chat turn"),
        f"span:ns:{trace}:{AGENT}": ("AgentRun", "helper"),
        f"span:ns:{trace}:{CYCLE}": ("AgentCycle", "Reasoning cycle"),
        f"span:ns:{trace}:{MODEL}": ("ModelCall", "m1"),
        f"span:ns:{trace}:{TOOL}": ("ToolCall", "calc"),
    }
    edges = {(s.rsplit(":", 1)[-1], t.rsplit(":", 1)[-1], d["type"])
             for s, t, d in graph.edges(data=True)}
    assert edges == {
        (trace, TURN, "INVOKED"), (TURN, AGENT, "INVOKED"), (AGENT, CYCLE, "INVOKED"),
        (CYCLE, MODEL, "INVOKED"), (CYCLE, TOOL, "INVOKED"),
    }
    def into(span: str) -> dict:
        return next(d for _s, t, d in graph.edges(data=True) if t.endswith(span))
    assert into(TURN)["browse_metadata"]["run_id"] == "run-7"
    assert "gen_ai.input.messages" not in into(AGENT)["browse_metadata"]["attributes"]
