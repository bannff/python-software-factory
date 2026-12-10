"""A damaged credential file is reported, never silently replaced."""
from pathlib import Path

import pytest

from factory.llm_gateway.runtime.credential_store import FileCredentialStore, resolve_credential


@pytest.mark.parametrize("damaged", ["{ nope", "[]"])
def test_damaged_file_is_left_alone(tmp_path: Path, damaged: str) -> None:
    path = tmp_path / "credentials.json"
    path.write_text(damaged)
    store = FileCredentialStore(path)
    for write in (lambda: store.set("A", "1"), lambda: store.delete("A")):
        with pytest.raises(OSError, match="damaged"):
            write()
    assert path.read_text() == damaged


def test_damaged_file_still_lets_the_environment_resolve(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    path = tmp_path / "credentials.json"
    path.write_text("{ nope")
    monkeypatch.setenv("SOME_KEY", "from-env")
    assert resolve_credential("SOME_KEY", FileCredentialStore(path)).source == "env"


def test_write_is_owner_only_and_leaves_no_temporary(tmp_path: Path) -> None:
    path = tmp_path / "config" / "credentials.json"
    FileCredentialStore(path).set("A", "1")
    assert path.stat().st_mode & 0o777 == 0o600
    assert path.parent.stat().st_mode & 0o777 == 0o700
    assert list(path.parent.iterdir()) == [path]
