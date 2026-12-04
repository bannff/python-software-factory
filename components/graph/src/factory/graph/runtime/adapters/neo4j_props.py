"""Make property maps storable in Neo4j.

Neo4j accepts only primitives and homogeneous lists of primitives as property
values. A nested map (a workflow run's ``input``/``result``) makes the whole
write fail, so such values are stored as canonical JSON strings instead (#543).
"""
from __future__ import annotations

import json
from typing import Any

_PRIMITIVE = (str, int, float, bool)


def _storable(value: Any) -> Any:
    if value is None or isinstance(value, _PRIMITIVE):
        return value
    if isinstance(value, (list, tuple)) and all(isinstance(item, _PRIMITIVE) for item in value):
        if len({type(item) for item in value}) <= 1:
            return list(value)
    return json.dumps(value, sort_keys=True, default=str)


def storable_properties(props: dict[str, Any]) -> dict[str, Any]:
    """Return a copy of ``props`` with every value Neo4j can store."""
    return {key: _storable(value) for key, value in props.items()}
