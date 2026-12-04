"""The ML Overview shows plain source rows and names the metric it charts."""
from __future__ import annotations

import logging

from factory.machine_learning.mcp.views_observatory import overview_view
from factory.machine_learning.runtime.observatory_projection import build_summary


def _source(name, value, *, durability, health="healthy", error=None):
    return {"name": name, "value": value, "health": health, "durability": durability, "freshness": "now", "error": error}


def _receipt(run_id="run-1", value=0.981):
    return {
        "run_id": run_id, "model_type": "sklearn_classifier", "experiment_name": "churn",
        "metrics": {"accuracy": value}, "timestamp": "2026-12-04T00:00:00Z",
    }


def _summary(training, *, error=None):
    health = "error" if error else "healthy"
    return build_summary([
        _source("training_receipts", training, durability="durable", health=health, error=error),
        _source("learning_runs", [], durability="event_backed"),
        _source("fine_tuning_jobs", [], durability="runtime"),
        _source("tracked_experiments", [], durability="runtime"),
    ])


def test_sources_have_plain_labels_and_durability():
    rows = _summary([_receipt()])["sources"]
    assert [(r["label"], r["durability"]) for r in rows] == [
        ("Training receipts", "Saved"), ("Learning runs", "Event log"),
        ("Fine-tuning jobs", "This session"), ("Experiments", "This session"),
    ]
    assert all(r["note"] is None and r["error_code"] is None for r in rows)
    assert {r["health_label"] for r in rows} == {"Healthy"}


def test_source_errors_reach_logs_not_the_ui(caplog):
    with caplog.at_level(logging.WARNING):
        row = _summary(None, error="tool_invoker unavailable")["sources"][0]
    assert (row["error_code"], row["health_label"]) == ("source_unavailable", "Unavailable")
    assert row["note"] == "Couldn't read this source right now."
    assert "tool_invoker" not in str(row)
    assert "tool_invoker unavailable" in caplog.text


def test_progress_bars_name_their_metric():
    point = _summary([_receipt()])["series"][-1]
    assert point["metric"] == "accuracy"
    assert point["label"] == "churn · accuracy"
    assert point["value"] == 0.981


def test_overview_view_reads_the_plain_fields():
    components = {c["id"]: c for c in overview_view()["components"]}
    layout = components["ml-overview-sources"]["props"]["item_layout"]
    assert (layout["title"], layout["badge"]["field"]) == ("$.label", "health_label")
    assert components["ml-overview-sources-heading"]["props"] == {"text": "Data sources", "variant": "large"}
    paths = [m["path"] for m in components["ml-overview-sources"]["props"]["detail"]["metadata"]]
    assert "$.error" not in paths
