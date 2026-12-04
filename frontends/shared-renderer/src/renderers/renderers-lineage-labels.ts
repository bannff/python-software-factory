/** Plain-word labels for lineage evidence. Backend codes stay generic (any
 * CamelCase type, SHOUTY relation or snake_case kind reads as words), so new
 * node kinds need no UI change. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** "TrainingRun" → "Training run"; "registry_model" → "registry model". */
export function words(code: string): string {
  const spaced = code.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[._:-]+/g, " ").trim().toLowerCase();
  return spaced;
}

export function typeLabel(code: string | undefined): string {
  const text = words(code ?? "") || "entity";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A UUID reads as its first 8 characters and a path as its last segment; the full value goes in a tooltip. */
export function shortValue(value: string): string {
  if (UUID.test(value)) return value.slice(0, 8);
  const segments = value.split("/").filter(Boolean);
  return value.includes("/") && segments.length ? segments[segments.length - 1] : value;
}
