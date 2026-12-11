"""Streaming is the default: only the streaming path saves a chat as a session."""
import pytest

from factory.api.runtime.ag_ui_routes import _streaming_enabled


@pytest.mark.parametrize(("value", "streams"), [
    (None, True), ("", True), ("on", True), ("off", False), ("0", False), ("False", False),
])
def test_streaming_unless_opted_out(monkeypatch, value, streams) -> None:
    if value is None:
        monkeypatch.delenv("CHAT_STREAMING", raising=False)
    else:
        monkeypatch.setenv("CHAT_STREAMING", value)
    assert _streaming_enabled() is streams
