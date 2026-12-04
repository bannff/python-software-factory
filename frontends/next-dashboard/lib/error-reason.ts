import { readableToolError } from "@companion-x/shared-renderer";

/** What the server said went wrong, or undefined when it said nothing specific.
 * `ApiError` carries it as `reason`; errors thrown by `unwrapToolData` carry it
 * as their message. Duck-typed so UI code need not import the API client. */
export function errorReason(error: unknown): string | undefined {
  if (!(error instanceof Error)) return undefined;
  if ("reason" in error) return typeof error.reason === "string" ? error.reason : undefined;
  // Transport failures embed raw bodies; the caller's own prose already says it failed.
  return readableToolError(error.message);
}

/** Operator-facing text: the component's own prose plus the server's reason. */
export function withReason(prose: string, reason: string | undefined): string {
  return reason ? `${prose} (${reason})` : prose;
}

/** A server reason worth showing a person: machine codes (snake_case, SHOUTY) and empties are dropped. */
export function readableReason(reason: string | null | undefined): string | undefined {
  const text = reason?.trim();
  if (!text || /^[A-Za-z0-9_.:-]+$/.test(text) && /[_A-Z]/.test(text) && !/\s/.test(text)) return undefined;
  return text;
}
