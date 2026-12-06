"""An authoring call passes the gateway only with a runtime-minted approval."""
from __future__ import annotations

from pathlib import Path

import pytest

from factory.mcp_server.runtime.access_control import GatewayAccessController
from factory.mcp_utils.interface import (
    AccessOperation, AccessPrincipal, push_envelope_updates, reset_envelope,
)
from factory.mcp_utils.runtime.approval_attestation import (
    APPROVAL_ATTRIBUTE, APPROVAL_GRANTED,
)
from factory.permissions.access import create_decision_point

_CONFIG = Path(__file__).parents[5] / "config" / "mcp_permissions"


@pytest.fixture
def controller(monkeypatch) -> GatewayAccessController:
    monkeypatch.setenv("MCP_PERMISSIONS_CONFIG_DIR", str(_CONFIG))
    return GatewayAccessController(create_decision_point())


def _principal(*roles: str) -> AccessPrincipal:
    return AccessPrincipal(
        subject="user-1", tenant_id="t", client_id="c", scopes=(),
        roles=roles, expires_at=None, claims={},
    )


def _op(category: str) -> AccessOperation:
    return AccessOperation(
        action="execute", public_name="workflow_save_definition", brick="workflow",
        source_name="workflow.authoring.save_definition", category=category,
    )


def _allowed(controller, principal, op, attributes=None) -> bool:
    token = push_envelope_updates(attributes=attributes) if attributes else None
    try:
        return controller.decide(principal, op).allowed
    finally:
        reset_envelope(token)


def test_authoring_denied_without_approval(controller) -> None:
    assert not _allowed(controller, _principal(), _op("authoring"))


def test_authoring_allowed_with_runtime_approval(controller) -> None:
    attrs = {APPROVAL_ATTRIBUTE: APPROVAL_GRANTED}
    assert _allowed(controller, _principal(), _op("authoring"), attrs)


def test_wrong_attestation_value_does_not_unlock(controller) -> None:
    assert not _allowed(controller, _principal(), _op("authoring"), {APPROVAL_ATTRIBUTE: "yes"})


def test_operator_still_allowed(controller) -> None:
    assert _allowed(controller, _principal("operator"), _op("authoring"))
