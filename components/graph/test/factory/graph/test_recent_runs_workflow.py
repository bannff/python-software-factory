"""Recent runs name their workflow so a picker needn't show a bare UUID (#546)."""
from __future__ import annotations

import asyncio

from factory.graph.runtime.ports import Entity
from factory.graph.runtime.runtime import GraphRuntime
from factory.graph.server import create_tool_catalog


def test_recent_runs_carry_workflow_id_and_type() -> None:
    runtime = GraphRuntime({"default_backend": "networkx"})
    runtime.get_graph("networkx").add_entity(Entity("workflow-run-r1", "WorkflowRun", {
        "run_id": "r1", "status": "succeeded", "started_at": "2026-12-03T00:00:00Z",
        "workflow_id": "ui-test-noop", "workflow_type": "UI test noop"}))
    tools = {t.name: t.fn for t in asyncio.run(create_tool_catalog(runtime).list_tools())}
    run = tools["graph_list_recent_runs"]().data.runs[0]
    assert (run.workflow_id, run.workflow_type) == ("ui-test-noop", "UI test noop")
