const segments = (path: string): string[] => path.split("/").filter(Boolean);

/** The folder name of `path`, with as many parents as it takes to stand apart from `among`.
 * Full paths are long and carry the account name; callers keep them as the value and hover title. */
export function projectLabel(path: string, among: readonly string[] = []): string {
  const parts = segments(path);
  const others = among.filter((other) => other !== path).map(segments);
  for (let depth = 1; depth < parts.length; depth += 1) {
    const label = parts.slice(-depth).join("/");
    if (others.every((other) => other.slice(-depth).join("/") !== label)) return label;
  }
  return path;
}
