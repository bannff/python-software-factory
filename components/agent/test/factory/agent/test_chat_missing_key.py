"""A chat model with no API key is a named no-go that reaches the stream (#644)."""
from __future__ import annotations

import pytest

pytest.importorskip("strands")

from factory.agent.runtime.adapters.strands_model import build_strands_model
from factory.agent.runtime.models import ErrorEvent
from factory.llm_gateway.interface import AgentCredentialError

from ._strands_contract_fakes import RepliedModel, _chat

_MODEL = "openrouter/openai/gpt-4o"


def test_missing_key_is_a_typed_credential_error(monkeypatch) -> None:
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)

    with pytest.raises(AgentCredentialError):
        build_strands_model(_MODEL)


@pytest.mark.asyncio
async def test_build_failure_ends_the_stream_with_the_no_model_message() -> None:
    def no_key(*_args, **_kwargs):
        raise AgentCredentialError("no key")

    chat = _chat(RepliedModel())
    chat._model_factory = no_key

    events = [event async for event in chat.stream("no-key-thread", "hi")]

    assert [type(e) for e in events] == [ErrorEvent]
    assert events[0].message.startswith("No chat model configured")
