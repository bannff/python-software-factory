import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { IdRuleHint, describeIdRule } from "../id-rule-hint";

describe("describeIdRule", () => {
  it("words the known patterns and never echoes an unknown one", () => {
    expect(describeIdRule("^[a-z0-9][a-z0-9-]{0,63}$")).toBe("Use lowercase letters, digits and hyphens, up to 64 characters.");
    expect(describeIdRule("^[a-z0-9][a-z0-9_-]{0,127}$")).toBe("Use lowercase letters, digits, hyphens and underscores, up to 128 characters.");
    expect(describeIdRule("^(foo|bar)+$")).toBeNull();
  });

  it("renders nothing for an unknown pattern until the ID is invalid, and then never prints the regex", () => {
    const quiet = render(<IdRuleHint pattern="^(foo|bar)+$" invalid={false} />);
    expect(quiet.container.textContent).toBe("");
    const loud = render(<IdRuleHint pattern="^(foo|bar)+$" invalid />);
    expect(loud.container.textContent).toContain("That ID is not allowed.");
    expect(loud.container.textContent).not.toContain("foo");
  });
});
