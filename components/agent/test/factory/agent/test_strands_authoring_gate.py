"""Authoring tools ask in ``ask`` mode, and only an allowed call carries the approval."""
from __future__ import annotations

from typing import Any

import pytest

pytest.importorskip("strands")

from factory.agent.runtime.adapters.strands_approval_rail import (
    ATTESTED_KEY, StrandsApprovalRail,
)
from factory.agent.runtime.adapters.strands_chat import StrandsChatAgent
from factory.agent.runtime.approval_gate import AUTHORING_SERVICE
from factory.agent.runtime.approval_policy import InMemoryApprovalPolicyStore
from factory.mcp_utils.interface import set_service

from ._strands_contract_fakes import NullClient
from ._strands_rail_fakes import ApprovalRoundTripModel, RecordingTool


class AttestationTool(RecordingTool):
    """Records whether the runtime marked this call as approved."""

    def __init__(self) -> None:
        super().__init__()
        self.attested: list[bool] = []

    async def stream(self, tool_use: Any, invocation_state: dict[str, Any], **kw: Any) -> Any:
        marked = str(tool_use.get("toolUseId", "")) in invocation_state.get(ATTESTED_KEY, ())
        self.attested.append(marked)
        async for event in super().stream(tool_use, invocation_state, **kw):
            yield event


def _chat(mode: str) -> tuple[StrandsChatAgent, AttestationTool]:
    set_service(AUTHORING_SERVICE, lambda: frozenset({"demo_tool"}))
    store = InMemoryApprovalPolicyStore()
    store.update("tenant", "owner", 0, tool_names=(), mode=mode)
    tool, model = AttestationTool(), ApprovalRoundTripModel()

    async def build() -> Any:
        from strands import Agent
        return Agent(
            agent_id="companion-x-default", name="t", system_prompt="x", model=model,
            tools=[tool], callback_handler=None, hooks=[StrandsApprovalRail(store)],
        )

    chat = StrandsChatAgent(NullClient(), lambda _m, **_k: model, model_id="fake",
                            approval_store=store)
    chat._build = build  # type: ignore[attr-defined]
    return chat, tool


async def _first_turn(chat: StrandsChatAgent) -> list[Any]:
    await chat._threads.get_or_build("t", "companion-x-default", chat._build)  # type: ignore[attr-defined]
    return [e async for e in chat.stream("t", "go", tenant_id="tenant", owner_id="owner")]


@pytest.mark.asyncio
async def test_authoring_tool_pauses_in_ask_mode_without_a_listed_name() -> None:
    chat, tool = _chat("ask")
    events = await _first_turn(chat)
    assert "interrupt" in [e.type for e in events]
    assert tool.ran == []


@pytest.mark.asyncio
async def test_authoring_tool_runs_attested_in_yolo_mode() -> None:
    chat, tool = _chat("yolo")
    events = await _first_turn(chat)
    assert "interrupt" not in [e.type for e in events]
    assert tool.attested == [True]


@pytest.mark.asyncio
async def test_authoring_tool_without_identity_runs_unattested() -> None:
    chat, tool = _chat("ask")
    await chat._threads.get_or_build("t", "companion-x-default", chat._build)  # type: ignore[attr-defined]
    [e async for e in chat.stream("t", "go")]
    assert tool.attested in ([False], [])
