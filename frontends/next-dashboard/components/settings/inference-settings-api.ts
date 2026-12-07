import { callTool } from "@/lib/api";
import { unwrapToolData } from "@/lib/tool-result-data";

export type InferenceProvider = "openrouter" | "ollama";
export type CredentialSource = "keychain" | "env" | "none";
export interface InferenceStatus {
  chatModel: string;
  store: string;
  ollamaBaseUrl: string;
  keySource: CredentialSource;
}

function parse(raw: unknown): InferenceStatus {
  const value = raw as Record<string, unknown> | null;
  const credentials = Array.isArray(value?.credentials) ? value.credentials : [];
  const source = (credentials[0] as { source?: unknown } | undefined)?.source;
  if (typeof value?.chat_model !== "string" || typeof value.store !== "string") {
    throw new Error("Model settings unavailable.");
  }
  return {
    chatModel: value.chat_model, store: value.store,
    ollamaBaseUrl: typeof value.ollama_base_url === "string" ? value.ollama_base_url : "",
    keySource: source === "keychain" || source === "env" ? source : "none",
  };
}

export async function getInferenceStatus(): Promise<InferenceStatus> {
  return parse(unwrapToolData(await callTool("inference_status")));
}

export async function configureInference(input: {
  provider: InferenceProvider; model: string; apiKey?: string; baseUrl?: string;
}): Promise<InferenceStatus> {
  const args: Record<string, unknown> = { provider: input.provider, model: input.model };
  if (input.apiKey) args.api_key = input.apiKey;
  if (input.baseUrl) args.base_url = input.baseUrl;
  return parse(unwrapToolData(await callTool("inference_configure", args)));
}

export async function clearInferenceKey(provider: InferenceProvider): Promise<InferenceStatus> {
  return parse(unwrapToolData(await callTool("inference_clear_key", { provider })));
}
