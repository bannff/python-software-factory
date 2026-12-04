"""Endpoint kinds type placeholder nodes without disturbing existing writes or entities."""
from __future__ import annotations

import hashlib
import json

import pytest
from pydantic import ValidationError

from factory.graph.runtime.adapters.networkx_adapter import NetworkXGraph
from factory.graph.runtime.provenance_models import (
    DurableSourcePage, GraphRelationshipWrite, immutable_digest, source_page_digest,
)


def _write(**update: str) -> GraphRelationshipWrite:
    return GraphRelationshipWrite(
        source_system="telemetry", source_identity="i", source_digest="d",
        relation_type="INVOKED", source_endpoint="a", target_endpoint="b",
        source_ref="r", visibility="internal", browse_metadata={"k": 1}, **update,
    )


def test_untyped_write_keeps_its_pre_kind_digest() -> None:
    write = _write()
    legacy = write.model_dump(mode="json", exclude={"source_kind", "target_kind", "target_name"})
    expected = hashlib.sha256(
        json.dumps(legacy, sort_keys=True, separators=(",", ":"), default=str).encode()
    ).hexdigest()
    assert immutable_digest(write) == expected
    assert immutable_digest(_write(target_kind="ToolCall")) != expected


def test_untyped_rebuild_page_keeps_its_pre_kind_digest() -> None:
    page = DurableSourcePage(
        snapshot_id="s", snapshot_digest="d", ordinal_start=0, records=(_write(),),
    )
    legacy = {
        "snapshot_id": "s", "snapshot_digest": "d", "ordinal_start": 0,
        "records": [_write().model_dump(mode="json", exclude={"source_kind", "target_kind", "target_name"})],
        "next_cursor": None,
    }
    expected = hashlib.sha256(
        json.dumps(legacy, sort_keys=True, separators=(",", ":"), default=str).encode()
    ).hexdigest()
    assert source_page_digest(page) == expected


@pytest.mark.parametrize("kind", ["Node", "ProvenanceTombstone", "ProvenanceCheckpoint", "toolcall", "Tool Call", "X`) DETACH DELETE n //", "A" * 65])
def test_kind_must_be_a_label_identifier(kind: str) -> None:
    with pytest.raises(ValidationError):
        _write(target_kind=kind)


def test_networkx_types_placeholders_but_never_retypes_entities() -> None:
    graph = NetworkXGraph()
    nx_graph = graph._get_graph()
    nx_graph.add_node("a", type="WorkflowRun")
    graph.write_relationship(_write(source_kind="Trace", target_kind="ToolCall", target_name="calc"))
    assert nx_graph.nodes["a"]["type"] == "WorkflowRun"
    assert (nx_graph.nodes["b"]["type"], nx_graph.nodes["b"]["name"]) == ("ToolCall", "calc")
