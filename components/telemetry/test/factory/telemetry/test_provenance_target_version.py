"""A mapping's target version pins a contract major, not an exact brick release."""
from __future__ import annotations

from datetime import datetime, timezone

import pytest

from factory.telemetry.runtime.provenance_mapping_models import (
    MappingActivationRecord, MaterializationMapping,
)
from factory.telemetry.runtime.provenance_resolution import validate_activation_targets


def _record() -> MappingActivationRecord:
    mapping = MaterializationMapping(
        mapping_id="graph", version="1", accepted_signals=("span",),
        target_brick="graph", target_capability="graph_write_relationship",
        target_version="1", max_fan_out=1,
    )
    return MappingActivationRecord(
        registry_version="1", mappings=(mapping,), edges=(),
        activated_at=datetime(2026, 1, 1, tzinfo=timezone.utc),
    )


def _capabilities(version: str) -> dict:
    return {"ok": True, "result": {"structured_content": {
        "ok": True, "data": {"name": "graph", "version": version},
    }}}


@pytest.mark.parametrize("reported", ["1", "1.0.0", "1.4.2"])
def test_major_pin_accepts_same_major_release(reported: str) -> None:
    record = _record()
    assert validate_activation_targets(record, lambda _t: _capabilities(reported)) is record


@pytest.mark.parametrize("reported", ["2.0.0", "10.0.0", "0.1.0", ""])
def test_major_pin_rejects_other_majors(reported: str) -> None:
    with pytest.raises(ValueError, match="unresolved materialization target"):
        validate_activation_targets(_record(), lambda _t: _capabilities(reported))
