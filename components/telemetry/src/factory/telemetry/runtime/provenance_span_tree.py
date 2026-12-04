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


def span_kind(name: str, attributes: Mapping[str, Any]) -> str:
    """Classify a span from its name and GenAI / MCP instrumentation attributes."""
    operation = attributes.get("gen_ai.operation.name")
    if _is_eval_run(attributes):
        return "EvalRun"
    if attributes.get("brick.name") == "agent" and attributes.get("tool.name") == "chat_stream":
        return "ChatTurn"
    if operation == "invoke_agent" or name.startswith("invoke_agent"):
        return "AgentRun"
    if operation == "execute_tool" or name.startswith("execute_tool") or "tool.name" in attributes:
        return "ToolCall"
    if operation == "chat" or name.startswith("chat"):
        return "ModelCall"
    if name == "execute_event_loop_cycle":
        return "AgentCycle"
    return "Span"


def _is_polling_noise(record: TelemetryStoredRecord) -> bool:
    # A root MCP tool span has no agent or workflow above it: UI reads and
    # health checks. Agent-brick roots (the AG-UI chat turn, which parents the
    # Strands spans) and eval runs are meaningful on their own, so they stay.
    attributes = record.item.attributes
    return (
        record.item.parent_span_id is None
        and "brick.name" in attributes
        and attributes.get("brick.name") != "agent"
        and not _is_eval_run(attributes)
    )


def span_tree_payload(
    record: TelemetryStoredRecord, context: AuthenticatedTelemetryContext,
) -> GraphRelationshipPayload | None:
    """Return the edge into this span, or None when the span is not projected."""
    item = record.item
    if item.trace_id is None or item.span_id is None or _is_polling_noise(record):
        return None
    payload = item.canonical_payload
    name = str(payload.get("name") or "") if isinstance(payload, Mapping) else ""
    kind = span_kind(name, item.attributes)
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
    )


def _digest(value: object) -> str:
    return hashlib.sha256(
        json.dumps(value, sort_keys=True, separators=(",", ":"), default=str).encode()
    ).hexdigest()


__all__ = ["RELATION", "span_kind", "span_tree_payload"]
