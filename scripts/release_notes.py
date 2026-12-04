"""Write GitHub Release notes from Conventional Commit subjects (#586).

Squash merges put each PR title on main as one subject, so grouping subjects by
type gives categorized notes without depending on PR labels, which are sparse.
Stdlib only: the release job runs it before installing anything.

Usage: release_notes.py <tag> [<previous-tag>]
"""

from __future__ import annotations

import re
import subprocess
import sys

SECTIONS = (("feat", "Features"), ("fix", "Fixes"), ("perf", "Performance"))
OTHER = "Maintenance"
_TYPE = re.compile(r"^(?P<type>[a-z]+)(?:\([^)]*\))?!?:\s*")


def section_for(subject: str) -> str:
    match = _TYPE.match(subject)
    kind = match.group("type") if match else ""
    return dict(SECTIONS).get(kind, OTHER)


def render(subjects: list[str], tag: str, previous: str | None, repo: str) -> str:
    groups: dict[str, list[str]] = {}
    for subject in subjects:
        groups.setdefault(section_for(subject), []).append(subject)
    lines: list[str] = []
    for title in [title for _, title in SECTIONS] + [OTHER]:
        if groups.get(title):
            lines += [f"## {title}", "", *(f"- {s}" for s in groups[title]), ""]
    if not lines:
        lines = ["No changes since the previous release.", ""]
    if previous:
        lines.append(f"**Full changelog:** https://github.com/{repo}/compare/{previous}...{tag}")
    else:
        lines.append("First public release.")
    return "\n".join(lines) + "\n"


def _git(*args: str) -> str:
    return subprocess.run(["git", *args], check=True, capture_output=True, text=True).stdout


def previous_tag(tag: str) -> str | None:
    try:
        return _git("describe", "--tags", "--abbrev=0", "--match", "v*.*.*", f"{tag}^").strip() or None
    except subprocess.CalledProcessError:
        return None


def main(argv: list[str]) -> int:
    tag = argv[1]
    previous = argv[2] if len(argv) > 2 else previous_tag(tag)
    span = f"{previous}..{tag}" if previous else tag
    subjects = [s for s in _git("log", "--no-merges", "--format=%s", span).splitlines() if s]
    repo = _git("config", "--get", "remote.origin.url").strip()
    repo = re.sub(r"^.*github\.com[:/]|\.git$", "", repo)
    sys.stdout.write(render(subjects, tag, previous, repo))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
