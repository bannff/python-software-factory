"""The activity stream's run_id_path names the key reward events carry."""

from factory.blockchain.mcp.dashboard_activity import _activity_row
from factory.blockchain.mcp.view_payload import _activity_stream


def test_reward_activity_rows_carry_their_run() -> None:
    key = _activity_stream()["props"]["detail"]["run_id_path"].removeprefix("$.")
    entry = {"event_type": "blockchain.reward.escrowed", "payload": {"run_id": "run-9", "amount": 5}}
    assert _activity_row(entry)[key] == "run-9"
