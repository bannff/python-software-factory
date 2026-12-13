import { unwrapToolData } from "@/lib/tool-result-data";

/**
 * What the generic tool card should show for a result: the payload inside
 * the response envelope, or the server's own failure text. Carrier detection
 * (mcp-ui, A2UI) keeps reading the raw value, which this never alters.
 */
export function cardResult(parsed: unknown): { data: unknown; failure?: string } {
  try {
    return { data: unwrapToolData(parsed) };
  } catch (error) {
    return { data: undefined, failure: error instanceof Error ? error.message : String(error) };
  }
}
