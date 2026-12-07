"""LangChain runtime: authoring asks in ``ask`` mode and attests only an allowed call."""
import pytest

pytest.importorskip("langchain")
pytest.importorskip("langgraph")

from factory.agent.runtime.approval_gate import AUTHORING_SERVICE
from factory.agent.runtime.approval_policy import InMemoryApprovalPolicyStore
from factory.mcp_utils.interface import (
    CapabilityDescriptor, CapabilityResult, CapabilityScope, set_service,
)
from factory.mcp_utils.runtime.scoped_capability_client import InMemoryScopedCapabilityClient


async def _run(monkeypatch, mode: str, approved: bool | None):
    import langgraph.types
    from factory.agent.runtime.adapters.langchain_tools import (
        bind_invocation, build_langchain_tools, reset_invocation,
    )
    from factory.agent.runtime.runtime_contracts import RuntimeInvocation

    set_service(AUTHORING_SERVICE, lambda: frozenset({"demo_tool"}))
    seen: list[dict] = []
    scope = CapabilityScope.create("policy", {"demo_tool"})

    async def handler(request):
        seen.append(request.correlation)
        return CapabilityResult(())

    client = InMemoryScopedCapabilityClient(
        scope, (CapabilityDescriptor("demo_tool", "d", {"type": "object", "properties": {}}),),
        {"demo_tool": handler},
    )
    store = InMemoryApprovalPolicyStore()
    store.update("tenant", "owner", 0, tool_names=(), mode=mode)
    asked: list[int] = []

    def fake_interrupt(_payload):
        asked.append(1)
        return {"approved": approved}

    monkeypatch.setattr(langgraph.types, "interrupt", fake_interrupt)
    tools = await build_langchain_tools(client, scope, store)
    token = bind_invocation(RuntimeInvocation(
        "run", "agent", "task", scope.digest, tenant_id="tenant", owner_id="owner",
    ))
    try:
        await tools[0].ainvoke({})
    finally:
        reset_invocation(token)
    return asked, seen


@pytest.mark.asyncio
async def test_ask_mode_approved_authoring_call_is_attested(monkeypatch) -> None:
    asked, seen = await _run(monkeypatch, "ask", True)
    assert asked == [1]
    assert seen[0]["attributes"] == {"approval": "granted"}


@pytest.mark.asyncio
async def test_ask_mode_denied_authoring_call_never_reaches_the_gateway(monkeypatch) -> None:
    asked, seen = await _run(monkeypatch, "ask", False)
    assert asked == [1] and seen == []


@pytest.mark.asyncio
async def test_yolo_mode_does_not_ask_and_attests(monkeypatch) -> None:
    asked, seen = await _run(monkeypatch, "yolo", None)
    assert asked == []
    assert seen[0]["attributes"] == {"approval": "granted"}
