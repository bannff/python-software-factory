"""Neo4j-bound properties are always storable (#543: WorkflowRun writes failed)."""
from __future__ import annotations

import json

from hypothesis import given, strategies as st

from factory.graph.runtime.adapters.neo4j_props import storable_properties

_PRIMS = st.one_of(st.none(), st.booleans(), st.integers(), st.floats(allow_nan=False), st.text())
_JSON = st.recursive(_PRIMS, lambda inner: st.lists(inner, max_size=3)
                     | st.dictionaries(st.text(max_size=5), inner, max_size=3), max_leaves=8)


def _neo4j_storable(value) -> bool:
    if value is None or isinstance(value, (str, int, float, bool)):
        return True
    return isinstance(value, list) and len({type(v) for v in value}) <= 1 and all(
        isinstance(v, (str, int, float, bool)) for v in value)


@given(st.dictionaries(st.text(max_size=8), _JSON, max_size=6))
def test_every_value_becomes_storable(props) -> None:
    assert all(_neo4j_storable(v) for v in storable_properties(props).values())


def test_run_record_maps_become_json_and_scalars_pass_through() -> None:
    out = storable_properties({"run_id": "r1", "status": "succeeded", "input": {"a": 1},
                               "result": None, "tags": ["x", "y"], "mixed": [1, "a"]})
    assert out["run_id"] == "r1" and out["result"] is None and out["tags"] == ["x", "y"]
    assert json.loads(out["input"]) == {"a": 1} and json.loads(out["mixed"]) == [1, "a"]
