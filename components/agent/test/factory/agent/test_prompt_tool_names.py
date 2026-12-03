"""Agent-visible prompts, docs and skills name tools by canonical name only (#406).

Scoped agents accept canonical names only, so a skill that says
``sandbox.execute`` or ``ml_train_timeseries`` names a tool the agent cannot
call. Any token the gateway resolves to a *different* canonical name is stale.
"""
from __future__ import annotations

import io
import re
import tokenize
from pathlib import Path

from factory.mcp_server.runtime.native_meta import META_TOOL_NAMES
from factory.mcp_server.runtime.scoped_surface import public_aliases

_ROOT = Path(__file__).resolve().parents[5]
_GLOBS = (
    "components/*/src/factory/*/skills/*/SKILL.md",
    "projects/*/skills/**/SKILL.md",
    "*/*/src/factory/*/mcp/prompts.py",
    "*/*/src/factory/*/mcp/docs*.py",
    "*/*/src/factory/*/mcp/*resources.py",
    "components/agent/src/factory/agent/runtime/companion/prompt.py",
)
# The gateway's own core tools are served under bare names.
_GATEWAY_CORE = META_TOOL_NAMES | {"get_capabilities", "health_check"}
# Needs a "_" or ".": bare words like "search" are prose, not tool references.
_TOKEN = re.compile(r"(?<![\w.])[A-Za-z_]\w*[_.][\w.]*\w")
_STRINGS = {tokenize.STRING, getattr(tokenize, "FSTRING_MIDDLE", tokenize.STRING)}


def _text(path: Path) -> str:
    """Prose for markdown; only string literals for Python (code is not agent-visible)."""
    source = path.read_text()
    if path.suffix != ".py":
        return source
    toks = tokenize.generate_tokens(io.StringIO(source).readline)
    return "\n".join(t.string for t in toks if t.type in _STRINGS)


def test_agent_visible_text_uses_canonical_tool_names(aggregator) -> None:
    aliases = public_aliases(aggregator)
    files = sorted({p for g in _GLOBS for p in _ROOT.glob(g) if "/test" not in str(p)})
    assert files, "no agent-visible prompt/skill files found"
    bad = []
    for path in files:
        for token in set(_TOKEN.findall(_text(path))) - _GATEWAY_CORE:
            fix = aliases.get(token, token)
            if fix != token:
                bad.append(f"{path.relative_to(_ROOT)}: {token} -> {fix}")
    assert not bad, "\n".join(sorted(bad))
