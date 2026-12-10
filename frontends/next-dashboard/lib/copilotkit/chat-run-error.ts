import { toast } from "sonner";

interface CopilotErrorEvent { error: Error; code: string; context: Record<string, unknown> }

const NO_MODEL = "No chat model is ready yet. Add a model and API key in Settings → Model, then send again.";

/** Plain-words notice for a failed chat run; null leaves the default handling alone. */
export function chatRunErrorNotice(event: CopilotErrorEvent): string | null {
  if (event.context?.runtimeErrorCode === "model_not_configured") return NO_MODEL;
  // The streaming path sends the message without a code.
  if (/no chat model configured/i.test(event.error?.message ?? "")) return NO_MODEL;
  // CopilotKit only logs a RUN_ERROR; the server words its message for the person.
  if (event.code === "agent_run_error_event") return event.error?.message || null;
  return null;
}

export function handleCopilotError(event: CopilotErrorEvent): void {
  const notice = chatRunErrorNotice(event);
  if (notice) toast.error(notice, { id: "chat-run-error", duration: 10000 });
}
