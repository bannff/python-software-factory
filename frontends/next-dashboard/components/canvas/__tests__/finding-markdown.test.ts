import { describe, expect, it } from "vitest";
import type { Finding } from "@/lib/types";
import { findingMarkdown } from "../finding-markdown";

const base: Finding = {
  id: "finding-abc", severity: "high", title: "Token leak", resource: "unknown", type: "security",
  description: "The token is logged.", timestamp: 1, source: "graph",
};

describe("findingMarkdown", () => {
  it("writes every field the finding has, in reading order", () => {
    const md = findingMarkdown({
      ...base, cwe: "CWE-532", category: "Information Disclosure", affected_resource_arn: "arn:aws:s3:::b",
      analysis_id: "an-1", evidence: "log line", remediation: "Redact it.",
    });
    expect(md).toBe([
      "## Token leak", "**Severity:** high", "**CWE:** CWE-532", "**Category:** Information Disclosure",
      "**ARN:** arn:aws:s3:::b", "**Analysis:** an-1", "", "The token is logged.",
      "\n### Evidence\n```\nlog line\n```", "\n### Remediation\nRedact it.",
    ].join("\n"));
  });

  it("leaves out fields the finding lacks, with no empty labels", () => {
    expect(findingMarkdown(base)).toBe("## Token leak\n**Severity:** high\n\nThe token is logged.");
  });
});
