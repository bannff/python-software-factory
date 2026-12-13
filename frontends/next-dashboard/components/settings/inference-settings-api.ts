import { callTool } from "@/lib/api";
import { unwrapToolData } from "@/lib/tool-result-data";

export type InferenceProvider = "openrouter" | "ollama" | "openai-compat";
export type CredentialSource = "keychain" | "env" | "none";
export interface InferenceStatus {
  chatModel: string;
  store: string;
  ollamaBaseUrl: string;
  keychainImport: boolean;
  compat: { profile: string; baseUrl: string; model: string };
  /** Where each provider's key comes from, by provider. */
  keySources: Partial<Record<InferenceProvider, CredentialSource>>;
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");

function parse(raw: unknown): InferenceStatus {
  const value = raw as Record<string, unknown> | null;
  const credentials = Array.isArray(value?.credentials) ? value.credentials : [];
  if (typeof value?.chat_model !== "string" || typeof value.store !== "string") {
    throw new Error("Model settings unavailable.");
  }
  return {
    chatModel: value.chat_model, store: value.store,
    ollamaBaseUrl: text(value.ollama_base_url),
    keychainImport: value.keychain_import === true,
    compat: { profile: text(value.compat_profile), baseUrl: text(value.compat_base_url), model: text(value.compat_model) },
    keySources: Object.fromEntries((credentials as { provider?: unknown; source?: unknown }[]).map(
      ({ provider, source }) => [provider, source === "keychain" || source === "env" ? source : "none"])),
  };
}

export async function getInferenceStatus(): Promise<InferenceStatus> {
  return parse(unwrapToolData(await callTool("inference_status")));
}

export async function configureInference(input: {
  provider: InferenceProvider; model: string; apiKey?: string; baseUrl?: string; profile?: string;
}): Promise<InferenceStatus> {
  const args: Record<string, unknown> = { provider: input.provider, model: input.model };
  if (input.apiKey) args.api_key = input.apiKey;
  if (input.baseUrl) args.base_url = input.baseUrl;
  if (input.profile) args.profile = input.profile;
  return parse(unwrapToolData(await callTool("inference_configure", args)));
}

export async function clearInferenceKey(provider: InferenceProvider, profile?: string): Promise<InferenceStatus> {
  return parse(unwrapToolData(await callTool("inference_clear_key", profile ? { provider, profile } : { provider })));
}

export async function importInferenceKey(input: {
  provider: InferenceProvider; service: string; account: string; profile?: string;
}): Promise<InferenceStatus> {
  const { profile, ...rest } = input;
  return parse(unwrapToolData(await callTool("inference_import_key", profile ? { ...rest, profile } : rest)));
}
