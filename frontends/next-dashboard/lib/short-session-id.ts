/** Session ids are "session-<uuid>"; the shared prefix would eat the whole 8-char preview. */
export const shortSessionId = (sessionId: string): string =>
  sessionId.replace(/^session-/, "").slice(0, 8);
