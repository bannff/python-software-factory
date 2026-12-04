"""The Games view shows each game once and only activity for games that still exist."""

from factory.games.mcp._summary_helpers import _activity_detail
from factory.games.mcp.dashboard_summary import _live_activity
from factory.games.mcp.views_streams import _activity_stream, _graph_context_stream


def test_activity_for_deleted_games_is_dropped_and_rows_name_the_game_type() -> None:
    games = [{"game_id": "g1", "game_type": "connect_four"}]
    activity = [
        {"event_id": "1", "game_id": "g1"},
        {"event_id": "2", "game_id": "53f6aaf4"},
        {"event_id": "3", "game_id": ""},
    ]
    rows = _live_activity(activity, games)
    assert [(r["event_id"], r["game_type"]) for r in rows] == [("1", "connect_four"), ("3", "")]


def test_activity_rows_show_the_game_type_and_no_run_field() -> None:
    props = _activity_stream()["props"]
    assert props["item_layout"]["subtitle"] == "$.game_type"
    assert "Run" not in [m["label"] for m in props["detail"]["metadata"]]


def test_graph_context_hides_when_empty() -> None:
    assert _graph_context_stream()["props"]["hide_when_empty"] is True


def test_move_detail_counts_columns_from_one() -> None:
    assert _activity_detail("game.move", {"move": {"column": 3}}) == "column 4"
