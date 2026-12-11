"""A failing model call reaches the person as what went wrong, not a crash."""
from __future__ import annotations

import pytest

pytest.importorskip("strands")

from openai import AsyncOpenAI
from strands.models.openai import OpenAIModel

from factory.agent.runtime.models import ErrorEvent

from ._strands_contract_fakes import _chat


def _unreachable() -> OpenAIModel:
    client = AsyncOpenAI(base_url="http://127.0.0.1:9/v1", api_key="x", max_retries=0)
    return OpenAIModel(client=client, model_id="m")


class _NoCredit(Exception):
    status_code = 402


class _BrokeModel(OpenAIModel):
    async def stream(self, *_args, **_kwargs):
        raise _NoCredit("payment required")
        yield  # pragma: no cover


@pytest.mark.asyncio
@pytest.mark.parametrize(("model", "says"), [
    (_unreachable(), "Could not reach the model endpoint"),
    (_BrokeModel(client=AsyncOpenAI(api_key="x"), model_id="m"), "credits exhausted"),
])
async def test_model_failure_is_named(model, says) -> None:
    events = [event async for event in _chat(model).stream("failing-thread", "hi")]

    assert [type(e) for e in events] == [ErrorEvent]
    assert says in events[0].message
