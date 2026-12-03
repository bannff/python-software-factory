"""Learning-run rows link through workflow_run_id, the Timeline's run id."""

from factory.machine_learning.mcp.views_learning import _item_list
from factory.machine_learning.runtime.learning_projection import _seed


def test_learning_rows_carry_the_workflow_run() -> None:
    key = _item_list()["props"]["detail"]["run_id_path"].removeprefix("$.")
    assert _seed({"workflow_run_id": "run-1", "run_id": "ml-1"}, "evt-1", "")[key] == "run-1"
