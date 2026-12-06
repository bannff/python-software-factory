from pathlib import Path

import pytest

from factory.agent.runtime.adapters.approval_policy_store import SqliteApprovalPolicyStore
from factory.agent.runtime.approval_policy import (
    ALWAYS_ASK, ApprovalPolicy, InMemoryApprovalPolicyStore, needs_approval,
)

AUTHORING = frozenset({"workflow_save_definition"})


def test_default_mode_is_ask() -> None:
    assert ApprovalPolicy().mode == "ask"


@pytest.mark.parametrize(
    "mode,listed,name,expected",
    [
        ("ask", (), "workflow_save_definition", True),
        ("ask", (), "kb_search", False),
        ("ask", ("kb_search",), "kb_search", True),
        ("yolo", ("kb_search",), "kb_search", False),
        ("yolo", (), "workflow_save_definition", False),
        ("yolo", (), next(iter(ALWAYS_ASK)), True),
        ("ask", (), next(iter(ALWAYS_ASK)), True),
    ],
)
def test_needs_approval(mode: str, listed: tuple[str, ...], name: str, expected: bool) -> None:
    policy = ApprovalPolicy(mode=mode, tool_names=listed)
    assert needs_approval(policy, name, AUTHORING) is expected


@pytest.mark.parametrize("make", [
    lambda tmp: InMemoryApprovalPolicyStore(),
    lambda tmp: SqliteApprovalPolicyStore(tmp / "a.db"),
])
def test_mode_round_trips_and_is_kept_when_omitted(tmp_path: Path, make) -> None:
    store = make(tmp_path)
    saved = store.update("t", "o", 0, tool_names=(), mode="yolo")
    assert store.get("t", "o").mode == "yolo"
    kept = store.update("t", "o", saved.revision, tool_names=("kb_search",))
    assert kept.mode == "yolo"


def test_sqlite_migrates_existing_rows_to_ask(tmp_path: Path) -> None:
    import sqlite3
    path = tmp_path / "old.db"
    with sqlite3.connect(path) as conn:
        conn.execute("""CREATE TABLE agent_approval_policies (
            tenant_id TEXT NOT NULL, owner_id TEXT NOT NULL,
            tool_names TEXT NOT NULL, revision INTEGER NOT NULL,
            PRIMARY KEY (tenant_id, owner_id))""")
        conn.execute("INSERT INTO agent_approval_policies VALUES ('t','o','[]',3)")
    assert SqliteApprovalPolicyStore(path).get("t", "o") == ApprovalPolicy(revision=3)


def test_mcp_tool_saves_and_reports_mode() -> None:
    from factory.agent.mcp import approval_policy as approval_mcp
    from factory.mcp_utils.interface import ToolCatalog, reset_envelope, set_envelope

    catalog = ToolCatalog("approval-mode-test")
    approval_mcp.register(catalog, InMemoryApprovalPolicyStore())
    tools = catalog.tool_map()
    token = set_envelope({"tenant_id": "t", "principal_id": "o"})
    try:
        default = tools["get_approval_policy"].fn()
        saved = tools["update_approval_policy"].fn(
            tool_names=[], expected_revision=0, mode="yolo",
        )
        kept = tools["update_approval_policy"].fn(
            tool_names=["demo_tool"], expected_revision=1,
        )
    finally:
        reset_envelope(token)
    assert default.data.mode == "ask"
    assert saved.data.mode == "yolo"
    assert kept.data.mode == "yolo"
