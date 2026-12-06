"""One approval gate for both runtimes: when to pause, and what an allowed call attests."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from factory.mcp_utils.interface import get_service
from factory.mcp_utils.runtime.approval_attestation import approval_attributes

from .approval_policy import ApprovalPolicyStore, needs_approval

AUTHORING_SERVICE = "agent_authoring_tool_names"


@dataclass(frozen=True, slots=True)
class Gate:
    ask: bool = False
    attest: bool = False


def authoring_tool_names() -> frozenset[str]:
    provider = get_service(AUTHORING_SERVICE)
    return provider() if provider is not None else frozenset()


def gate_for(
    store: ApprovalPolicyStore | None, tenant_id: str | None, owner_id: str | None,
    name: str,
) -> Gate:
    """No store or identity means no gate and no attestation, so authoring stays denied."""
    if store is None or tenant_id is None or owner_id is None:
        return Gate()
    authoring = authoring_tool_names()
    policy = store.get(tenant_id, owner_id)
    return Gate(
        ask=needs_approval(policy, name, authoring),
        attest=name in authoring,
    )


def attested(correlation: dict[str, Any], attest: bool) -> dict[str, Any]:
    if not attest:
        return correlation
    return {
        **correlation,
        "attributes": {**dict(correlation.get("attributes") or {}), **approval_attributes()},
    }


__all__ = ["AUTHORING_SERVICE", "Gate", "attested", "authoring_tool_names", "gate_for"]
