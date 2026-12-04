"""Endpoint kinds type placeholder nodes without disturbing existing writes or entities."""
from __future__ import annotations

import hashlib
import json

import pytest
from pydantic import ValidationError

from factory.graph.runtime.adapters.networkx_adapter import NetworkXGraph
from factory.graph.runtime.provenance_models import GraphRelationshipWrite, immutable_digest


def _write(**update: str) -> GraphRelationshipWrite:
    return GraphRelationshipWrite(
        source_system="telemetry", source_identity="i", source_digest="d",
        relation_type="INVOKED", source_endpoint="a", target_endpoint="b",
        source_ref="r", visibility="internal", browse_metadata={"k": 1}, **update,
    )


def test_untyped_write_keeps_its_pre_kind_digest() -> None:
    write = _write()
    legacy = write.model_dump(mode="json", exclude={"source_kind", "target_kind"})
    expected = hashlib.sha256(
        json.dumps(legacy, sort_keys=True, separators=(",", ":"), default=str).encode()
    ).hexdigest()
    assert immutable_digest(write) == expected
    assert immutable_digest(_write(target_kind="ToolCall")) != expected


@pytest.mark.parametrize("kind", ["toolcall", "Tool Call", "X`) DETACH DELETE n //", "A" * 65])
def test_kind_must_be_a_label_identifier(kind: str) -> None:
    with pytest.raises(ValidationError):
        _write(target_kind=kind)


def test_networkx_types_placeholders_but_never_retypes_entities() -> None:
    graph = NetworkXGraph()
    nx_graph = graph._get_graph()
    nx_graph.add_node("a", type="WorkflowRun")
    graph.write_relationship(_write(source_kind="Trace", target_kind="ToolCall"))
    assert nx_graph.nodes["a"]["type"] == "WorkflowRun"
    assert nx_graph.nodes["b"]["type"] == "ToolCall"
