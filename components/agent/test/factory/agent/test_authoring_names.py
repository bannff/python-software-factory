from factory.agent.runtime.approval_policy import ALWAYS_ASK
from factory.mcp_server.runtime.scoped_surface import (
    authoring_public_names, public_aliases,
)


def test_authoring_names_are_public_and_nonempty(aggregator) -> None:
    names = authoring_public_names(aggregator)
    assert len(names) > 50
    assert names <= set(public_aliases(aggregator).values())


def test_always_ask_names_are_real_public_tools(aggregator) -> None:
    assert ALWAYS_ASK <= set(public_aliases(aggregator).values())
