"""Owner-facing inference setup tools: status, configure, clear key (#8).

Identity comes from the ambient envelope and fails closed: configuring the
machine's inference credential is an owner action, never an anonymous one.
Credentials are write-only — no tool returns a value.
"""
from __future__ import annotations

from typing import Any

from factory.mcp_utils.interface import ToolResult, call_origin, deterministic, fail, get_envelope, ok, operational
from factory.mcp_utils.registration import typed_tool

from ..runtime import inference_config
from ..runtime.inference_config import InferenceStatus
from .contracts import EmptyInput
from .contracts.inference import ClearKeyInput, ConfigureInferenceInput, ImportKeyInput

_DENIED = "inference_owner_required"


def _owner_present() -> bool:
    """An identified caller acting directly (the dashboard), never an agent or workflow.

    Agent and workflow calls carry a principal too; letting them through would let
    a prompt-injected agent replace the machine's key, model or endpoint.
    """
    envelope = get_envelope() or {}
    if not (str(envelope.get("tenant_id") or "").strip() and str(envelope.get("principal_id") or "").strip()):
        return False
    origin = call_origin(
        run_id=envelope.get("workflow_run_id") or envelope.get("run_id"),
        session_id=envelope.get("session_id"), agent_id=envelope.get("agent_id"),
    )
    return origin == "direct"


def register(mcp: Any, _get_runtime: Any = None) -> None:
    @typed_tool(mcp)
    @deterministic(input_model=EmptyInput, output_model=InferenceStatus)
    def inference_status() -> ToolResult[InferenceStatus]:
        """Show the chat model in force and where each credential comes from (never its value)."""
        return ok(inference_config.status())

    @typed_tool(mcp)
    @operational(input_model=ConfigureInferenceInput, output_model=InferenceStatus, idempotent=False)
    def inference_configure(
        provider: str, model: str, api_key: str | None = None, base_url: str | None = None,
        profile: str | None = None,
    ) -> ToolResult[InferenceStatus]:
        """Choose the provider and model; store the key in the OS keychain (write-only)."""
        if not _owner_present():
            return fail(_DENIED)
        try:
            return ok(inference_config.configure(provider, model, api_key, base_url, profile))  # type: ignore[arg-type]
        except ValueError as exc:
            return fail(str(exc))
        except OSError:
            return fail("The credential store refused the write.")

    @typed_tool(mcp)
    @operational(input_model=ClearKeyInput, output_model=InferenceStatus, idempotent=True)
    def inference_clear_key(provider: str, profile: str | None = None) -> ToolResult[InferenceStatus]:
        """Remove the stored key for a provider; an environment key, if any, still applies."""
        if not _owner_present():
            return fail(_DENIED)
        try:
            return ok(inference_config.clear_key(provider, profile))  # type: ignore[arg-type]
        except ValueError as exc:
            return fail(str(exc))
        except OSError:
            return fail("The credential store refused the write.")

    @typed_tool(mcp)
    @operational(input_model=ImportKeyInput, output_model=InferenceStatus, idempotent=True)
    def inference_import_key(
        provider: str, service: str, account: str, profile: str | None = None,
    ) -> ToolResult[InferenceStatus]:
        """Copy a key you already keep in your Keychain (named by you) into this app's own item."""
        if not _owner_present():
            return fail(_DENIED)
        try:
            return ok(inference_config.import_key(provider, service, account, profile))  # type: ignore[arg-type]
        except ValueError as exc:
            return fail(str(exc))
        except OSError:
            return fail("The credential store refused the write.")
