"""Span-tree projection: typed parent→child edges for agent, model, tool and eval spans."""
from __future__ import annotations

import hashlib
import json
from collections.abc import Mapping
from typing import Any

from .provenance_models import AuthenticatedTelemetryContext, TelemetryStoredRecord
from .provenance_payload import GraphRelationshipPayload, canonical_run_id

RELATION = "INVOKED"
_KEPT_ATTRIBUTES = (
    "gen_ai.agent.name", "gen_ai.request.model", "gen_ai.tool.name",
    "gen_ai.tool.status", "gen_ai.usage.input_tokens", "gen_ai.usage.output_tokens",
    "brick.name", "tool.name", "tool.status",
)


# Evals tools that execute an evaluation; the rest are reads (lists, gets).
_EVAL_RUN_TOOLS = ("evals_evaluate", "evals_run_", "evals_record_run",
                   "evals_review_and_record", "evals_sop_run", "evaluate_output")


def _is_eval_run(attributes: Mapping[str, Any]) -> bool:
    tool = attributes.get("tool.name")
    return (
        attributes.get("brick.name") == "evals"
        and isinstance(tool, str) and tool.startswith(_EVAL_RUN_TOOLS)
    )


def span_kind(name: str, attributes: Mapping[str, Any]) -> str | None:
    """Classify agent and eval activity; None means the span is not projected.

    MCP brick spans are dropped (except the AG-UI chat turn and eval runs): UI
    reads arrive as brick spans, and a tool an agent calls already appears as
    its Strands ``execute_tool`` span.
    """
    operation = attributes.get("gen_ai.operation.name")
    if _is_eval_run(attributes):
        return "EvalRun"
    if attributes.get("brick.name") == "agent" and attributes.get("tool.name") == "chat_stream":
        return "ChatTurn"
    if "brick.name" in attributes:
        return None
    if operation == "invoke_agent" or name.startswith("invoke_"):
        return "AgentRun"
    if operation == "execute_tool" or name.startswith("execute_tool"):
        return "ToolCall"
    if operation == "chat" or name == "chat":
        return "ModelCall"
    if name == "execute_event_loop_cycle":
        return "AgentCycle"
    return None


_NAME_ATTRIBUTE = {
    "ToolCall": "gen_ai.tool.name", "ModelCall": "gen_ai.request.model",
    "AgentRun": "gen_ai.agent.name", "EvalRun": "tool.name",
}


def display_name(kind: str, span_name: str, attributes: Mapping[str, Any]) -> str:
    """The node's human name: the tool, model or agent it stands for."""
    value = attributes.get(_NAME_ATTRIBUTE.get(kind, ""))
    if isinstance(value, str) and value.strip():
        return value.strip()[:256]
    if kind == "ChatTurn":
        return "Chat turn"
    if kind == "AgentCycle":
        return "Reasoning cycle"
    return span_name[:256]


def span_tree_payload(
    record: TelemetryStoredRecord, context: AuthenticatedTelemetryContext,
) -> GraphRelationshipPayload | None:
    """Return the edge into this span, or None when the span is not projected."""
    item = record.item
    if item.trace_id is None or item.span_id is None:
        return None
    payload = item.canonical_payload
    name = str(payload.get("name") or "") if isinstance(payload, Mapping) else ""
    kind = span_kind(name, item.attributes)
    if kind is None:
        return None
    namespace = context.source_namespace
    target = f"span:{namespace}:{item.trace_id}:{item.span_id}"
    if item.parent_span_id is None:
        source, source_kind = f"trace:{namespace}:{item.trace_id}", "Trace"
    else:
        source, source_kind = f"span:{namespace}:{item.trace_id}:{item.parent_span_id}", ""
    metadata: dict[str, Any] = {
        "name": name[:256], "kind": kind, "trace_id": item.trace_id,
        "span_id": item.span_id, "parent_span_id": item.parent_span_id,
        "telemetry_ref": record.telemetry_ref,
        "attributes": {
            key: item.attributes[key] for key in _KEPT_ATTRIBUTES if key in item.attributes
        },
    }
    run_id = canonical_run_id(item.attributes)
    if run_id is not None:
        metadata["run_id"] = run_id
    identity = _digest([context.tenant_id, context.producer_id, item.trace_id, item.span_id])
    return GraphRelationshipPayload(
        source_system="telemetry",
        source_identity="telemetry-span-" + identity,
        source_digest=_digest(metadata),
        relation_type=RELATION,
        source_endpoint=source[:512], target_endpoint=target[:512],
        source_ref=record.telemetry_ref, visibility=context.visibility,
        browse_metadata=metadata, source_kind=source_kind, target_kind=kind,
        target_name=display_name(kind, name, item.attributes),
    )


def _digest(value: object) -> str:
    return hashlib.sha256(
        json.dumps(value, sort_keys=True, separators=(",", ":"), default=str).encode()
    ).hexdigest()


__all__ = ["RELATION", "display_name", "span_kind", "span_tree_payload"]
