"""The configure tools fail closed without an owner and are write-only."""
import asyncio
from unittest.mock import patch

import pytest
from factory.mcp_utils.runtime.tool_catalog import ToolCatalog

from factory.llm_gateway.mcp import inference


@pytest.fixture
def tool():
    catalog = ToolCatalog("test")
    inference.register(catalog)
    return lambda name: asyncio.run(catalog.get_tool(name)).fn


def test_configure_refuses_without_owner_identity(tool) -> None:
    with patch.object(inference, "get_envelope", return_value={}):
        result = tool("inference_configure")(provider="ollama", model="llama3")
    assert not result.ok and "owner" in str(result.error)


def test_configure_with_owner_succeeds_and_hides_key(tool, tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("COMPANION_X_CONFIG_DIR", str(tmp_path))
    owner = {"tenant_id": "t", "principal_id": "p"}
    with patch.object(inference, "get_envelope", return_value=owner):
        result = tool("inference_configure")(provider="openrouter", model="a/b", api_key="sk-secret-1")
        shown = tool("inference_status")()
    assert result.ok and "sk-secret-1" not in result.model_dump_json() + shown.model_dump_json()
    assert shown.data.credentials[0].source == "keychain"
