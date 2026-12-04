"""Release notes group Conventional Commit subjects into fixed sections (#586)."""

from __future__ import annotations

import importlib.util
from pathlib import Path

_SPEC = importlib.util.spec_from_file_location(
    "release_notes", Path(__file__).resolve().parents[1] / "release_notes.py"
)
assert _SPEC and _SPEC.loader
notes = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(notes)


def test_subjects_land_in_their_section() -> None:
    assert notes.section_for("feat(ui): item_list hide_when_empty (#582)") == "Features"
    assert notes.section_for("fix!: drop legacy flag") == "Fixes"
    assert notes.section_for("chore(deps): bump mcp") == "Maintenance"
    assert notes.section_for("Merge something odd") == "Maintenance"


def test_render_orders_sections_and_links_the_compare_view() -> None:
    body = notes.render(["chore: tidy", "fix(ml): badge (#576)", "feat: releases"], "v0.37.0", "v0.36.0", "o/r")
    assert body.index("## Features") < body.index("## Fixes") < body.index("## Maintenance")
    assert "- fix(ml): badge (#576)" in body
    assert body.rstrip().endswith("https://github.com/o/r/compare/v0.36.0...v0.37.0")


def test_first_release_has_no_compare_link() -> None:
    body = notes.render([], "v0.36.0", None, "o/r")
    assert "No changes" in body and "First public release." in body and "compare" not in body
