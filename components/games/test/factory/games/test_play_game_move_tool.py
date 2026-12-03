"""play_game names the move tool each game type actually accepts; game_type is an enum (#406)."""
from __future__ import annotations

import asyncio
import re

import pytest
from factory.games.runtime.runtime import GamesRuntime
from factory.games.server import create_mcp_server

_MOVE_TOOLS = re.compile(r"\bgames_(?:ctf_|security_)?move\b")
# Which tool's input shape each rules adapter consumes (see mcp/operational.py).
_EXPECTED = {"connect_four": "games_move", "ctf_challenge": "games_ctf_move"}


@pytest.fixture(scope="module")
def server():
    return create_mcp_server(GamesRuntime({"store_backend": "memory"}))


def _play_game(server, game_type: str) -> str:
    result = asyncio.run(server.render_prompt("play_game", {"game_type": game_type}))
    return result.messages[0].content.text


@pytest.mark.parametrize("game_type", GamesRuntime.available_game_types())
def test_play_game_names_exactly_the_move_tool_for_its_type(server, game_type: str) -> None:
    text = _play_game(server, game_type)
    assert set(_MOVE_TOOLS.findall(text)) == {_EXPECTED.get(game_type, "games_security_move")}
    assert ("column=" in text) == (game_type == "connect_four")


def test_play_game_rejects_an_unknown_game_type(server) -> None:
    with pytest.raises(Exception):
        _play_game(server, "chess")


def test_create_game_type_is_a_schema_enum_of_registered_types(server) -> None:
    tool = asyncio.run(server.get_tool("games_create"))
    schema = tool.fn._mcp_input_model.model_json_schema()
    assert schema["properties"]["game_type"]["enum"] == GamesRuntime.available_game_types()
