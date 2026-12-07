const KNOWN = /^\^\[a-z0-9\]\[a-z0-9(_?)-\]\{0,(\d+)\}\$$/;

/** Words for the backend-published ID pattern; null for a shape we do not recognise, so a raw regex is never shown. */
export function describeIdRule(pattern: string): string | null {
  const match = KNOWN.exec(pattern);
  if (!match) return null;
  const allowed = match[1] ? "lowercase letters, digits, hyphens and underscores" : "lowercase letters, digits and hyphens";
  return `Use ${allowed}, up to ${Number(match[2]) + 1} characters.`;
}

/** Shows the ID rule under an ID field in plain words and flags a mismatch inline. */
export function IdRuleHint({ pattern, invalid }: { pattern: string | null; invalid: boolean }) {
  if (!pattern) return null;
  const rule = describeIdRule(pattern);
  if (!rule && !invalid) return null;
  return (
    <p className={`-mt-2 text-[11px] ${invalid ? "text-destructive" : "text-muted-foreground"}`}>
      {invalid && <span role="alert">That ID is not allowed.</span>} {rule}
    </p>
  );
}
