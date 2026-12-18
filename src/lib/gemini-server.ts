import { GoogleGenAI, type Schema } from "@google/genai";

const PLACEHOLDER_TOKENS = new Set([
  "",
  "your_key_here",
  "your_key_1",
  "optional_backup_key_2",
  "your_api_key",
]);

function isUsableKey(raw: string | null | undefined): raw is string {
  if (!raw) return false;
  const k = raw.trim();
  if (k.length < 12) return false;
  if (PLACEHOLDER_TOKENS.has(k.toLowerCase())) return false;
  if (k.toLowerCase().includes("your_key") || k.toLowerCase().includes("optional_backup")) {
    return false;
  }
  return true;
}

/**
 * Collects API keys strictly inside request handlers.
 * Priority: optional BYOK `x-user-gemini-key` header first, then comma-separated `process.env.GEMINI_API_KEY`.
 */
export function collectApiKeys(request?: Request): string[] {
  const keys: string[] = [];
  const byok = request?.headers.get("x-user-gemini-key");
  if (isUsableKey(byok)) {
    keys.push(byok.trim());
  }

  const envRaw = process.env.GEMINI_API_KEY ?? "";
  for (const part of envRaw.split(",")) {
    if (isUsableKey(part) && !keys.includes(part.trim())) {
      keys.push(part.trim());
    }
  }
  return keys;
}

export function isQuotaOrRateLimitError(err: unknown): boolean {
  if (!err) return false;
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number; code?: number })?.status ??
    (err as { code?: number })?.code;
  if (status === 429) return true;
  const lower = msg.toLowerCase();
  return (
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests")
  );
}

export interface GeminiJsonCallOptions {
  keys: string[];
  primaryModel: string;
  fallbackModel: string;
  systemInstruction: string;
  responseSchema: Schema;
  parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  >;
  temperature?: number;
}

export interface GeminiJsonCallResult {
  text: string;
  modelUsed: string;
  usedFallback: boolean;
}

/**
 * Multi-key rotation + automatic Flash -> Flash-Lite fallback on HTTP 429 / quota errors.
 * Initializes `new GoogleGenAI({ apiKey })` strictly per call (never module top-level).
 */
export async function generateStructuredJson(
  opts: GeminiJsonCallOptions
): Promise<GeminiJsonCallResult> {
  const modelsToTry =
    opts.fallbackModel && opts.fallbackModel !== opts.primaryModel
      ? [opts.primaryModel, opts.fallbackModel]
      : [opts.primaryModel];

  let lastError: unknown = null;

  for (let mIdx = 0; mIdx < modelsToTry.length; mIdx++) {
    const model = modelsToTry[mIdx];
    const usedFallback = mIdx > 0;
    let sawQuotaError = false;

    for (let kIdx = 0; kIdx < opts.keys.length; kIdx++) {
      const apiKey = opts.keys[kIdx];
      try {
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
          model,
          contents: [{ role: "user", parts: opts.parts }],
          config: {
            systemInstruction: opts.systemInstruction,
            responseMimeType: "application/json",
            responseSchema: opts.responseSchema,
            temperature: opts.temperature ?? 0.2,
          },
        });
        const text = response.text?.trim() ?? "";
        if (!text) {
          throw new Error("Empty structured output from Gemini.");
        }
        return { text, modelUsed: model, usedFallback };
      } catch (err) {
        lastError = err;
        if (isQuotaOrRateLimitError(err)) {
          sawQuotaError = true;
          // Rotate to next backup key before falling back to flash-lite
          continue;
        }
        // Non-quota error (e.g. invalid key): try next key if available, otherwise rethrow
        if (kIdx < opts.keys.length - 1) continue;
        throw err;
      }
    }

    if (!sawQuotaError) {
      break;
    }
  }

  if (isQuotaOrRateLimitError(lastError)) {
    throw new Error(
      "Free Gemini quota reached across configured keys (including Flash-Lite fallback). Try one of the 5 instant zero-API presets, wait a minute, or add your own free Google AI Studio key via the top-bar API Settings gear."
    );
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini request failed.");
}
