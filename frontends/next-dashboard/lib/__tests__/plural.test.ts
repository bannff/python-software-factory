import { describe, expect, it } from "vitest";
import { plural } from "@/lib/plural";

describe("plural", () => {
  it("uses the singular for exactly one", () => expect(plural(1, "experiment")).toBe("experiment"));
  it.each([0, 2, 12])("uses the plural for %i", (n) => expect(plural(n, "experiment")).toBe("experiments"));
  it("takes an irregular plural", () => expect(plural(2, "query", "queries")).toBe("queries"));
});
