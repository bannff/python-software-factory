from __future__ import annotations

from factory.ui.runtime.a2ui.components import COMPONENT_CATALOG


def test_item_list_schema_allows_hide_when_empty() -> None:
    assert "hide_when_empty" in COMPONENT_CATALOG["ItemList"].optional_props
