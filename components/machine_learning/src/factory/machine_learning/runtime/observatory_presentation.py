"""Plain-language projection of Observatory sources and progress for the UI."""
from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger(__name__)

_SOURCE_LABELS = {
    "training_receipts": "Training receipts",
    "learning_runs": "Learning runs",
    "fine_tuning_jobs": "Fine-tuning jobs",
    "tracked_experiments": "Experiments",
}
_DURABILITY_LABELS = {"durable": "Saved", "event_backed": "Event log", "runtime": "This session"}
# Raw reader errors name internal tools; the UI gets a plain badge, a typed code and a plain line.
_HEALTH_NOTES = {
    "healthy": ("Healthy", None, None),
    "degraded": ("Partial", "source_partial", "Some records couldn't be read."),
    "error": ("Unavailable", "source_unavailable", "Couldn't read this source right now."),
}


def present_source(source: dict[str, Any]) -> dict[str, Any]:
    """Return one source row in plain words; the raw error goes to the log only."""
    name, health = source.get("name", ""), source.get("health", "error")
    if source.get("error"):
        logger.warning("ML Observatory source %s is %s: %s", name, health, source["error"])
    health_label, code, note = _HEALTH_NOTES.get(health, _HEALTH_NOTES["error"])
    durability = source.get("durability", "")
    return {
        "name": name, "label": _SOURCE_LABELS.get(name, name.replace("_", " ").capitalize()),
        "durability": _DURABILITY_LABELS.get(durability, durability), "health": health,
        "health_label": health_label, "freshness": source.get("freshness"), "error_code": code, "note": note,
    }


def _point(name: Any, metric: str, value: Any, timestamp: Any) -> dict[str, Any]:
    return {
        "label": f"{str(name)[:18]} · {metric}" if metric else str(name)[:18],
        "metric": metric, "value": value, "timestamp": timestamp or "",
    }


def progress_series(runs: list[dict[str, Any]], learning: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    """Latest runs oldest-first, each bar naming the metric it plots."""
    series = [
        _point(r.get("experiment_name") or r.get("run_id"), r.get("primary_metric") or "", r.get("primary_value", 0), r.get("timestamp"))
        for r in reversed(runs[:10])
    ]
    if series or not learning:
        return series
    return [
        _point(r.get("display_title") or r.get("run_id"), "score", r.get("score"), r.get("updated_at"))
        for r in reversed(learning[:10]) if isinstance(r.get("score"), (int, float))
    ]


__all__ = ["present_source", "progress_series"]
