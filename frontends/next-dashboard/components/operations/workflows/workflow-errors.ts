import { errorReason, readableReason, withReason } from "@/lib/error-reason";

/** Failure text for a workflow action: the prose, plus the server's reason only when a person can read it. */
export function failureText(prose: string, cause: unknown): string {
  return withReason(prose, readableReason(errorReason(cause)));
}

/** Typed codes from `workflow_authoring_upsert_workflow_definition`, in plain words. */
export function saveFailureText(cause: unknown): string {
  const code = errorReason(cause) ?? "";
  if (code === "workflow_yaml_invalid") return "The YAML couldn’t be read. Check the indentation and colons.";
  if (code === "workflow_id_invalid") return "Use only letters, numbers, - and _ in the ID.";
  if (code.startsWith("workflow_definition_invalid")) {
    const field = code.split(":")[1];
    return field ? `The definition has a problem at “${field}”.` : "The definition isn’t a valid workflow.";
  }
  return failureText("Couldn’t save that definition.", cause);
}
