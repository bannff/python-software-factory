import { describe, expect, it } from "vitest";
import { readableToolError } from "../tool-error";

describe("readableToolError", () => {
  it.each([
    'Error POSTing to endpoint: {"detail":"Local backend is unavailable"}',
    "Error POSTing to endpoint (HTTP 502): Bad Gateway",
    "Error GETting to endpoint: <html></html>",
    "artifacts_list timed out after 10s",
    "",
    undefined,
  ])("drops %s", (message) => {
    expect(readableToolError(message)).toBeUndefined();
  });

  it("keeps a server reason a person can read", () => {
    expect(readableToolError("insufficient funds")).toBe("insufficient funds");
  });
});
