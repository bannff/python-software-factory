"""Pick the CI lanes and pytest suites a pull request can affect (#470).

Run on the PR merge commit: ``HEAD^1..HEAD`` is exactly the PR's effect on the
base branch. Unknown or broad paths fall back to the full suite, so a wrong
guess costs minutes, never coverage. Stdlib only: it runs before ``uv sync``.
"""

from __future__ import annotations

import os
import re
import subprocess
import sys
from fnmatch import fnmatch
from pathlib import Path

BROAD = (
    "uv.lock", "pyproject.toml", "projects/*", "conftest.py", "*/conftest.py",
    "config/*", "scripts/*", ".github/workflows/*",
    "components/mcp_utils/*", "components/config/*", "bases/mcp_server/*", "bases/api/*",
)
# Paths no Python suite reads.
INERT = ("frontends/*", "docs/*", "*.md", ".claude/*", ".agents/*", ".nvmrc", "LICENSE")
# Backend files the frontend tests read (shortcuts.test.ts).
FRONTEND_READS = ("components/ui/test/factory/ui/fixtures/*",)
PYTHON_ONLY = ("components/*", "bases/*", "uv.lock", "pyproject.toml", "docs/*", "*.md")
# Not part of the core lane: dataset needs packages the core venv lacks, and
# machine_learning runs as its own property subset.
SEPARATE = {"dataset", "machine_learning"}
_IMPORT = re.compile(r"^\s*(?:from|import)\s+factory\.([a-z_][a-z0-9_]*)", re.MULTILINE)


def _matches(path: str, patterns: tuple[str, ...]) -> bool:
    return any(fnmatch(path, pattern) for pattern in patterns)


def brick_of(path: str) -> str | None:
    parts = path.split("/")
    return parts[1] if len(parts) > 2 and parts[0] in ("components", "bases") else None


def reverse_imports(root: Path) -> dict[str, set[str]]:
    """Map each brick to the bricks whose source or tests import it."""
    users: dict[str, set[str]] = {}
    for brick_dir in [*root.glob("components/*"), *root.glob("bases/*")]:
        if not brick_dir.is_dir():
            continue
        users.setdefault(brick_dir.name, set())
        for source in brick_dir.rglob("*.py"):
            for used in set(_IMPORT.findall(source.read_text(errors="ignore"))) - {brick_dir.name}:
                users.setdefault(used, set()).add(brick_dir.name)
    return users


def affected(changed: set[str], users: dict[str, set[str]]) -> set[str]:
    seen, stack = set(changed), list(changed)
    while stack:
        for user in users.get(stack.pop(), ()):
            if user not in seen:
                seen.add(user)
                stack.append(user)
    return seen


def select(
    paths: list[str], users: dict[str, set[str]], always: list[str], root: Path = Path("."),
) -> dict[str, str]:
    """Decide the lanes for these changed paths. Pure: the tests drive it directly."""
    reasons: list[str] = []
    bricks: set[str] = set()
    full = not paths
    if full:
        reasons.append("no changed paths found: full suite")
    for path in paths:
        if _matches(path, BROAD):
            full = True
            reasons.append(f"broad path {path}: full suite")
        elif (brick := brick_of(path)) is not None:
            bricks.add(brick)
        elif not _matches(path, INERT):
            full = True
            reasons.append(f"unrecognized path {path}: full suite")
    frontend = full or any(
        _matches(p, FRONTEND_READS) or not _matches(p, PYTHON_ONLY) for p in paths
    )
    if full:
        return {"python": "full", "suites": "", "ml": "true",
                "frontend": "true", "reasons": "; ".join(reasons)}
    hit = affected(bricks, users)
    suites = sorted(
        f"{kind}/{b}/test" for b in hit - SEPARATE for kind in ("components", "bases")
        if (root / kind / b / "test").is_dir()
    )
    python = "selected" if bricks else "none"
    reasons.append(f"changed bricks {sorted(bricks)} reach {len(hit)} via imports" if bricks
                   else "no Python brick changed")
    return {
        "python": python,
        "suites": " ".join(dict.fromkeys([*suites, *always])) if bricks else "",
        "ml": "true" if "machine_learning" in hit else "false",
        "frontend": "true" if frontend else "false",
        "reasons": "; ".join(reasons),
    }


def changed_paths() -> list[str] | None:
    """Files the PR merge commit changes, or None outside a two-parent merge."""
    parents = subprocess.run(["git", "rev-list", "--parents", "-n1", "HEAD"],
                             capture_output=True, text=True, check=True).stdout.split()
    if len(parents) != 3:
        return None
    out = subprocess.run(["git", "diff", "--name-only", "HEAD^1", "HEAD"],
                         capture_output=True, text=True, check=True).stdout
    return [line for line in out.splitlines() if line]


def main() -> int:
    paths = changed_paths()
    always = os.environ.get("CORE_SUITES", "").split()
    result = select(paths or [], reverse_imports(Path(".")), always)
    for key, value in result.items():
        print(f"{key}: {value}")
    if output := os.environ.get("GITHUB_OUTPUT"):
        with open(output, "a", encoding="utf-8") as handle:
            handle.writelines(f"{key}={value}\n" for key, value in result.items())
    return 0


if __name__ == "__main__":
    sys.exit(main())
