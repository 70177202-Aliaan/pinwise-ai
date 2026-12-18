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
  if (
    k.toLowerCase().includes("your_key") ||
    k.toLowerCase().includes("optional_backup")
  ) {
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

function getErrorCodeAndText(err: unknown): {
  statusCode: number | null;
  lowerText: string;
} {
  if (!err) return { statusCode: null, lowerText: "" };
  const obj = err as {
    status?: number;
    code?: number;
    error?: { code?: number; status?: string; message?: string };
    message?: string;
  };
  const statusCode =
    typeof obj.status === "number"
      ? obj.status
      : typeof obj.code === "number"
        ? obj.code
        : typeof obj.error?.code === "number"
          ? obj.error.code
          : null;

  const rawText =
    err instanceof Error
      ? err.message
      : typeof obj.message === "string"
        ? obj.message
        : String(err);

  return { statusCode, lowerText: rawText.toLowerCase() };
}

export function isQuotaOrRateLimitError(err: unknown): boolean {
  const { statusCode, lowerText } = getErrorCodeAndText(err);
  if (statusCode === 429) return true;
  return (
    lowerText.includes("429") ||
    lowerText.includes("resource_exhausted") ||
    lowerText.includes("quota") ||
    lowerText.includes("rate limit") ||
    lowerText.includes("too many requests")
  );
}

export function isHighDemandOrUnavailableError(err: unknown): boolean {
  const { statusCode, lowerText } = getErrorCodeAndText(err);
  if (
    statusCode === 500 ||
    statusCode === 502 ||
    statusCode === 503 ||
    statusCode === 504
  ) {
    return true;
  }
  return (
    lowerText.includes("503") ||
    lowerText.includes("500") ||
    lowerText.includes("502") ||
    lowerText.includes("504") ||
    lowerText.includes("unavailable") ||
    lowerText.includes("high demand") ||
    lowerText.includes("overloaded") ||
    lowerText.includes("internal error") ||
    lowerText.includes("deadline_exceeded") ||
    lowerText.includes("timeout") ||
    lowerText.includes("timed out") ||
    lowerText.includes("etimedout") ||
    lowerText.includes("econnreset") ||
    lowerText.includes("fetch failed") ||
    lowerText.includes("temporarily unavailable")
  );
}

export function isModelNotFoundError(err: unknown): boolean {
  const { statusCode, lowerText } = getErrorCodeAndText(err);
  if (statusCode === 404) return true;
  return (
    lowerText.includes("404") ||
    lowerText.includes("not_found") ||
    lowerText.includes("not found") ||
    lowerText.includes("is not supported for generatecontent")
  );
}

/**
 * Returns true for any transient error (429, 500, 503, UNAVAILABLE, RESOURCE_EXHAUSTED,
 * "high demand", overloaded) or unavailable model ID so the next fallback model is tried immediately.
 */
export function shouldRetryWithFallbackModel(err: unknown): boolean {
  return (
    isQuotaOrRateLimitError(err) ||
    isHighDemandOrUnavailableError(err) ||
    isModelNotFoundError(err)
  );
}

export function isAuthKeyError(err: unknown): boolean {
  const { statusCode, lowerText } = getErrorCodeAndText(err);
  if (statusCode === 401 || statusCode === 403) return true;
  return (
    lowerText.includes("api_key_invalid") ||
    lowerText.includes("api key not valid") ||
    lowerText.includes("invalid api key") ||
    lowerText.includes("permission_denied") ||
    lowerText.includes("unauthorized")
  );
}

/**
 * Converts any Gemini SDK or network error into a clean, human-readable message
 * (never exposes raw JSON error payloads to the client).
 */
export function formatHumanGeminiError(
  err: unknown,
  contextLabel = "AI request"
): { message: string; status: number } {
  if (isAuthKeyError(err)) {
    return {
      status: 401,
      message:
        "Your Gemini API key appears invalid or lacks permission. Verify GEMINI_API_KEY or update your personal key in the top-bar API settings.",
    };
  }

  if (isQuotaOrRateLimitError(err)) {
    return {
      status: 429,
      message:
        "Free Gemini API quota was reached across all fallback models. Wait a minute, explore the 5 instant zero-API presets, or add your own free Google AI Studio key in API settings.",
    };
  }

  if (isHighDemandOrUnavailableError(err)) {
    return {
      status: 503,
      message:
        "All free Gemini models are temporarily busy. Please try again in a few seconds, or explore one of the 5 instant zero-API presets.",
    };
  }

  if (isModelNotFoundError(err)) {
    return {
      status: 503,
      message:
        "Configured Gemini models are currently unavailable for this API key. Check GEMINI_ARCHITECT_MODEL / GEMINI_LIVE_MODEL or retry shortly.",
    };
  }

  if (err instanceof Error) {
    const trimmed = err.message.trim();
    const looksLikeJson =
      trimmed.startsWith("{") ||
      trimmed.startsWith("[") ||
      trimmed.includes('"error":') ||
      trimmed.includes('"status":');
    if (!looksLikeJson && trimmed.length > 0 && trimmed.length <= 220) {
      return { status: 500, message: trimmed };
    }
  }

  return {
    status: 503,
    message: `Could not complete the ${contextLabel} right now due to a temporary Gemini service issue. Please try again shortly.`,
  };
}

export class GeminiFallbackError extends Error {
  readonly httpStatus: number;
  constructor(message: string, httpStatus: number) {
    super(message);
    this.name = "GeminiFallbackError";
    this.httpStatus = httpStatus;
  }
}

export interface GeminiJsonCallOptions {
  keys: string[];
  models: string[];
  createClient: (apiKey: string) => GoogleGenAI;
  systemInstruction: string;
  responseSchema: Schema;
  parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  >;
  temperature?: number;
  contextLabel?: string;
}

export interface GeminiJsonCallResult {
  text: string;
  modelUsed: string;
  usedFallback: boolean;
}

/**
 * Ordered model fallback + multi-key rotation across transient errors
 * (HTTP 429, 500, 503, UNAVAILABLE, RESOURCE_EXHAUSTED, "high demand", overloaded, or 404).
 */
export async function generateStructuredJson(
  opts: GeminiJsonCallOptions
): Promise<GeminiJsonCallResult> {
  const modelsToTry = Array.from(
    new Set(opts.models.map((m) => m.trim()).filter(Boolean))
  );

  let lastError: unknown = null;

  for (let mIdx = 0; mIdx < modelsToTry.length; mIdx++) {
    const model = modelsToTry[mIdx];
    const usedFallback = mIdx > 0;
    let shouldTryNextModel = false;

    for (let kIdx = 0; kIdx < opts.keys.length; kIdx++) {
      // Rotate starting key across fallback models when multiple keys are configured
      const apiKey = opts.keys[(mIdx + kIdx) % opts.keys.length];
      try {
        const ai = opts.createClient(apiKey);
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

        // If the model itself is overloaded / high demand / 503 / 500 / 404,
        // move immediately to the next fallback model rather than stalling on retries.
        if (isHighDemandOrUnavailableError(err) || isModelNotFoundError(err)) {
          shouldTryNextModel = true;
          break;
        }

        // On 429 / quota / rate limit, rotate to the next backup API key first,
        // then fall back to the next model in the list.
        if (isQuotaOrRateLimitError(err)) {
          shouldTryNextModel = true;
          continue;
        }

        // Auth or other key-specific error: try next backup key if present.
        if (kIdx < opts.keys.length - 1) {
          continue;
        }

        // Stop if non-transient error (e.g. invalid API key on all keys).
        if (!shouldRetryWithFallbackModel(err)) {
          const formatted = formatHumanGeminiError(err, opts.contextLabel);
          throw new GeminiFallbackError(formatted.message, formatted.status);
        }
        shouldTryNextModel = true;
      }
    }

    if (!shouldTryNextModel) {
      break;
    }
  }

  const formatted = formatHumanGeminiError(lastError, opts.contextLabel);
  throw new GeminiFallbackError(formatted.message, formatted.status);
}
