"""Item lists that link to a run point run_id_path at a key their rows really carry."""

from factory.games.mcp._summary_helpers import _activity_row, _game_row
from factory.games.mcp.views_sessions import _game_sessions
from factory.games.mcp.views_streams import _activity_stream


def _key(spec: dict) -> str:
    return spec["props"]["detail"]["run_id_path"].removeprefix("$.")


def test_session_rows_carry_the_launching_run() -> None:
    row = _game_row({"game_id": "g1", "config": {"run_id": "run-7"}})
    assert row[_key(_game_sessions())] == "run-7"


def test_activity_rows_carry_the_workflow_run() -> None:
    entry = {"event_type": "game.finished", "payload": {"workflow_run_id": "run-8"}}
    assert _activity_row(entry)[_key(_activity_stream())] == "run-8"
