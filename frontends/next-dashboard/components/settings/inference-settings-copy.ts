import { errorReason, readableReason, withReason } from "@/lib/error-reason";

const MODEL_PHRASE: Readonly<Partial<Record<string, (name: string) => string>>> = {
  openrouter: (name) => `${name} via OpenRouter`,
  ollama: (name) => `${name} on Ollama (local)`,
  "openai-compat": (name) => `the ${name} OpenAI-compatible endpoint`,
};

/** "provider/model" in words; an unknown provider is shown as stored. */
export function chatModelLabel(chatModel: string): string {
  const [provider, ...rest] = chatModel.split("/");
  const phrase = MODEL_PHRASE[provider];
  return phrase && rest.length ? phrase(rest.join("/")) : chatModel;
}

export function inferenceFailure(prose: string, cause: unknown): string {
  const reason = errorReason(cause);
  if (reason === "inference_owner_required") return `${prose} It can only be changed by you, from this dashboard.`;
  return withReason(prose, readableReason(reason));
}
