import { describe, expect, it } from "vitest";
import { errorReason, withReason } from "@/lib/error-reason";

describe("transport failures carry no reason worth showing", () => {
  it.each([
    'Error POSTing to endpoint: {"detail":"Local backend is unavailable"}',
    "Error POSTing to endpoint (HTTP 502): Bad Gateway",
    "Error GETting to endpoint: <html>…</html>",
  ])("drops %s", (message) => {
    const reason = errorReason(new Error(message));
    expect(reason).toBeUndefined();
    expect(withReason("Wallets are unavailable.", reason)).toBe("Wallets are unavailable.");
  });

  it("keeps an ordinary server reason", () => {
    expect(errorReason(new Error("insufficient funds"))).toBe("insufficient funds");
  });
});
