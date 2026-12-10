"""The dashboard shows run-error text to the person, so a crash stays generic (#644)."""
from __future__ import annotations

import json
from typing import AsyncIterator
from unittest.mock import patch

from .test_ag_ui_chat_streaming import _make_client, _parse_sse, _streaming_env


def test_chat_stream_crash_never_leaks_the_exception_text() -> None:
    async def _boom() -> AsyncIterator:
        raise RuntimeError("endpoint=https://private token=abc")
        yield  # pragma: no cover

    with _streaming_env(), \
         patch("factory.agent.interface.get_chat_agent_stream",
               new=lambda *_a, **_k: _boom()):
        response = _make_client().post("/ag-ui/run", content=json.dumps({
            "threadId": "t-boom",
            "messages": [{"role": "user", "content": "go"}],
        }))

    err = next(e for e in _parse_sse(response.text) if e["type"] == "RUN_ERROR")
    assert err["message"] == "Chat is temporarily unavailable. Please retry."
