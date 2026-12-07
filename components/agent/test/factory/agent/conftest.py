"""Hermetic session-store isolation for agent-brick tests.

The phase-2 durable session repository defaults to the shared
``./.storage/strands-sessions.db``; tests that build ``StrandsChatAgent``
fakes must never touch (or leak into) that real file. Autouse here:
every test in the brick runs with the strands sessions DB redirected to
a per-test temp path. Opt into the REAL default only in explicit
durability tests that set the env var themselves.
"""
from __future__ import annotations

import pytest

from factory.mcp_server.core import get_config
from factory.mcp_server.runtime.aggregator import MCPAggregator
from factory.mcp_server.runtime.brick_selection import resolve_brick_names


@pytest.fixture(autouse=True)
def _no_leaked_authoring_provider():
    """Server construction registers a process-global provider that would rebuild
    the MCP server inside unrelated rail tests; each test starts without one."""
    from factory.agent.runtime.approval_gate import AUTHORING_SERVICE
    from factory.mcp_utils.interface import set_service

    set_service(AUTHORING_SERVICE, None)
    yield
    set_service(AUTHORING_SERVICE, None)


@pytest.fixture(autouse=True)
def _isolated_strands_sessions_db(tmp_path, monkeypatch):
    monkeypatch.setenv(
        "COMPANION_X_STRANDS_SESSIONS_DB_PATH",
        str(tmp_path / "strands-sessions.db"),
    )


@pytest.fixture(scope="module")
def aggregator() -> MCPAggregator:
    """Live gateway aggregator over the configured bricks (catalog-backed tests)."""
    agg = MCPAggregator()
    agg.set_available_bricks(resolve_brick_names(get_config()))
    return agg
