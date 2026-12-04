"""Item lists that link to a run point run_id_path at a key their rows really carry."""

from factory.games.mcp._summary_helpers import _activity_row
from factory.games.mcp.views_streams import _activity_stream


def _key(spec: dict) -> str:
    return spec["props"]["detail"]["run_id_path"].removeprefix("$.")


def test_activity_rows_carry_the_workflow_run() -> None:
    entry = {"event_type": "game.finished", "payload": {"workflow_run_id": "run-8"}}
    assert _activity_row(entry)[_key(_activity_stream())] == "run-8"
