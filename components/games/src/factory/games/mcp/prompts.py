"""MCP Prompt registration for Games brick.

Guided workflows for playing games, training agents, and debugging.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Callable

from typing import Any

from ..runtime.game_catalog import GameType
from .templates import MOVE_EXAMPLES, PROMPT_TEMPLATES

if TYPE_CHECKING:
    from ..runtime.runtime import GamesRuntime


def register(mcp: Any, get_runtime: Callable[[], "GamesRuntime"]) -> None:
    """Register all Games prompts with the MCP server."""

    @mcp.prompt()
    def play_game(game_type: GameType = "connect_four") -> str:
        """Generate guidance for playing a game interactively."""
        runtime = get_runtime()
        move_tool = runtime.get_rules(game_type).move_tool
        games = runtime.list_games(status="active", limit=1)
        current = f"Active games: {len(games)}" if games else "No active games"
        return PROMPT_TEMPLATES["play_game"]["template"].format(
            game_type=game_type, current_state=current,
            move_example=MOVE_EXAMPLES[move_tool])

    @mcp.prompt()
    def train_agent() -> str:
        """Generate guidance for RL training with the games brick."""
        return PROMPT_TEMPLATES["train_agent"]["template"]

    @mcp.prompt()
    def debug_game(game_id: str = "") -> str:
        """Generate guidance for debugging a game session."""
        return PROMPT_TEMPLATES["debug_game"]["template"].format(
            game_id=game_id or "<game_id>")
