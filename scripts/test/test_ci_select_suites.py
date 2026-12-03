"""Pins the CI selection rules: changed files -> lanes and suites (#470)."""

from __future__ import annotations

import importlib.util
from pathlib import Path

import pytest

_SPEC = importlib.util.spec_from_file_location(
    "ci_select_suites", Path(__file__).resolve().parents[1] / "ci_select_suites.py"
)
assert _SPEC and _SPEC.loader
sel = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(sel)

# leaf <- mid <- top: changing leaf reaches all three.
USERS = {"leaf": {"mid"}, "mid": {"top"}, "top": set(), "lonely": set(), "machine_learning": set()}
ALWAYS = ["scripts/test/test_ci_select_suites.py"]


@pytest.fixture
def root(tmp_path: Path) -> Path:
    for brick in USERS:
        (tmp_path / "components" / brick / "test").mkdir(parents=True)
    return tmp_path


def _run(paths: list[str], root: Path) -> dict[str, str]:
    return sel.select(paths, USERS, ALWAYS, root)


@pytest.mark.parametrize("path", [
    "uv.lock", "pyproject.toml", "projects/companion_x/pyproject.toml", "config/ci-known-failures.txt",
    ".github/workflows/ci.yml", "scripts/ci_select_suites.py", "components/mcp_utils/src/x.py",
    "components/lonely/conftest.py", "Makefile",
])
def test_broad_or_unknown_paths_run_everything(path: str, root: Path) -> None:
    result = _run([path], root)
    assert (result["python"], result["ml"], result["frontend"]) == ("full", "true", "true")


def test_no_diff_runs_everything(root: Path) -> None:
    assert _run([], root)["python"] == "full"


def test_frontend_and_docs_only_skip_python(root: Path) -> None:
    result = _run(["frontends/next-dashboard/app/page.tsx", "docs/guide.md", "README.md"], root)
    assert (result["python"], result["suites"], result["frontend"]) == ("none", "", "true")


def test_brick_change_runs_its_dependents_plus_always(root: Path) -> None:
    result = _run(["components/leaf/src/factory/leaf/core.py"], root)
    assert result["python"] == "selected"
    assert result["suites"].split() == [
        "components/leaf/test", "components/mid/test", "components/top/test", *ALWAYS,
    ]
    assert (result["ml"], result["frontend"]) == ("false", "false")


def test_leaf_with_no_users_runs_only_itself(root: Path) -> None:
    assert _run(["components/lonely/src/x.py"], root)["suites"].split() == [
        "components/lonely/test", *ALWAYS,
    ]


def test_machine_learning_goes_to_its_own_lane(root: Path) -> None:
    result = _run(["components/machine_learning/src/x.py"], root)
    assert result["ml"] == "true"
    assert "components/machine_learning/test" not in result["suites"].split()


def test_frontend_runs_when_a_backend_fixture_it_reads_changes(root: Path) -> None:
    path = "components/ui/test/factory/ui/fixtures/shortcut_chords.json"
    assert _run([path], root)["frontend"] == "true"


def test_reverse_imports_reads_source_and_tests(tmp_path: Path) -> None:
    for brick, body in (("a", ""), ("b", "from factory.a import x\n"), ("c", "import factory.b\n")):
        src = tmp_path / "components" / brick / "test"
        src.mkdir(parents=True)
        (src / "test_x.py").write_text(body)
    users = sel.reverse_imports(tmp_path)
    assert sel.affected({"a"}, users) == {"a", "b", "c"}
    assert sel.affected({"c"}, users) == {"c"}
