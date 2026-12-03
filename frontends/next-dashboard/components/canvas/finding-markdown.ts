import type { Finding } from "@/lib/types";

/** A finding as Markdown for pasting into an issue or a chat; absent fields are left out. */
export function findingMarkdown(f: Finding): string {
  return [
    `## ${f.title}`,
    `**Severity:** ${f.severity}`,
    f.cwe && `**CWE:** ${f.cwe}`,
    f.category && `**Category:** ${f.category}`,
    f.affected_resource_arn && `**ARN:** ${f.affected_resource_arn}`,
    f.analysis_id && `**Analysis:** ${f.analysis_id}`,
    "",
    f.description,
    f.evidence && `\n### Evidence\n\`\`\`\n${f.evidence}\n\`\`\``,
    f.remediation && `\n### Remediation\n${f.remediation}`,
  ].filter((line): line is string => typeof line === "string").join("\n");
}
