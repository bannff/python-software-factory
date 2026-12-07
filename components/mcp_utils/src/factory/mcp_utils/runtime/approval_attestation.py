"""Envelope attribute the agent runtime sets once a user has approved an authoring call.

Only runtime code writes it (after an approve, or in ``yolo`` mode); it is
read from the ambient envelope, never from tool arguments, so a model cannot
claim approval it was not given.
"""
from __future__ import annotations

from ..context import get_envelope

APPROVAL_ATTRIBUTE = "approval"
APPROVAL_GRANTED = "granted"


def approval_attributes() -> dict[str, str]:
    return {APPROVAL_ATTRIBUTE: APPROVAL_GRANTED}


def is_approved() -> bool:
    attributes = (get_envelope() or {}).get("attributes") or {}
    return attributes.get(APPROVAL_ATTRIBUTE) == APPROVAL_GRANTED


__all__ = ["APPROVAL_ATTRIBUTE", "APPROVAL_GRANTED", "approval_attributes", "is_approved"]
