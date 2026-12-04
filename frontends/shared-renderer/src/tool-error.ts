/** MCP client HTTP failures embed the raw response body ("Error POSTing to endpoint: {…}"). */
const TRANSPORT_FAILURE = /^Error [A-Z]+t?ing to endpoint\b/;
/** Our own fetch timeout names the tool ("artifacts_list timed out after 10s"). */
const TIMEOUT = /\btimed out after \d+s$/;

/** Fallback when a load failed for a reason a person can't act on. */
export const LOAD_FAILED = "Couldn't load this. Try again in a moment.";

/**
 * A failure message worth showing a person, or undefined when it is transport
 * noise (raw bodies, tool names) that the caller's own prose should replace.
 */
export function readableToolError(message: string | null | undefined): string | undefined {
  const text = message?.trim();
  if (!text || TRANSPORT_FAILURE.test(text) || TIMEOUT.test(text)) return undefined;
  return text;
}
