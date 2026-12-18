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

/**
 * Builds a speed-first deduplicated free-tier fallback chain.
 * Pushes slower reasoning models (like `gemini-4-hydrogen`) to the very end
 * so fast Flash-Lite / Flash models respond in 3–6 seconds.
 */
export function buildFastModelChain(
  envPrimary?: string,
  envFallback?: string
): string[] {
  const slowModels = new Set(["gemini-4-hydrogen"]);
  const ordered: string[] = [];
  const deferred: string[] = [];

  const add = (m?: string) => {
    const clean = m?.trim();
    if (!clean) return;
    if (slowModels.has(clean)) {
      if (!deferred.includes(clean)) deferred.push(clean);
      return;
    }
    if (!ordered.includes(clean)) ordered.push(clean);
  };

  add("gemini-3.5-flash-lite");
  add("gemini-3.8-flash");
  add("gemini-3.6-flash");
  add(envFallback);
  add(envPrimary);
  add("gemini-2.5-flash-lite");
  add("gemini-2.5-flash");

  return [...ordered, ...deferred];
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

export function isThinkingConfigUnsupportedError(err: unknown): boolean {
  const { lowerText } = getErrorCodeAndText(err);
  return (
    lowerText.includes("thinking") &&
    (lowerText.includes("not supported") ||
      lowerText.includes("unknown name") ||
      lowerText.includes("invalid argument") ||
      lowerText.includes("400"))
  );
}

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
 * Converts any Gemini SDK or network error into plain, everyday English.
 */
export function formatHumanGeminiError(
  err: unknown,
  contextLabel = "request"
): { message: string; status: number } {
  if (isAuthKeyError(err)) {
    return {
      status: 401,
      message:
        "Your Gemini API key was rejected. Check GEMINI_API_KEY or update your personal key in API settings.",
    };
  }

  if (isQuotaOrRateLimitError(err)) {
    return {
      status: 429,
      message:
        "Free API limits were reached right now. Wait a few seconds, pick a sample project, or add your own key in API settings.",
    };
  }

  if (isHighDemandOrUnavailableError(err)) {
    return {
      status: 503,
      message:
        "AI servers are briefly busy. Please try again in a few seconds, or load a sample project below.",
    };
  }

  if (isModelNotFoundError(err)) {
    return {
      status: 503,
      message:
        "The configured Gemini model is not available for this key. Please retry shortly.",
    };
  }

  if (err instanceof Error) {
    const trimmed = err.message.trim();
    const looksLikeJson =
      trimmed.startsWith("{") ||
      trimmed.startsWith("[") ||
      trimmed.includes('"error":') ||
      trimmed.includes('"status":');
    if (!looksLikeJson && trimmed.length > 0 && trimmed.length <= 200) {
      return { status: 500, message: trimmed };
    }
  }

  return {
    status: 503,
    message: `Could not finish the ${contextLabel} right now. Please try again in a few seconds.`,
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
  maxOutputTokens?: number;
  perAttemptTimeoutMs?: number;
  contextLabel?: string;
}

export interface GeminiJsonCallResult {
  text: string;
  modelUsed: string;
  usedFallback: boolean;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Model ${label} timed out after ${Math.round(ms / 1000)}s`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

/**
 * Fast, resilient multi-model auto-fallback + multi-key rotation.
 * - Strict 12-second Promise.race timeout per model attempt
 * - Disables slow thinking tokens (`thinkingBudget: 0`) on 2.5 models for 3–6s JSON latency
 * - Immediately fails over on 429, 500, 502, 503, 504, 404, high demand, overloaded, or timeout
 */
export async function generateStructuredJson(
  opts: GeminiJsonCallOptions
): Promise<GeminiJsonCallResult> {
  const modelsToTry = Array.from(
    new Set(opts.models.map((m) => m.trim()).filter(Boolean))
  );
  const timeoutMs = opts.perAttemptTimeoutMs ?? 12_000;

  let lastError: unknown = null;

  for (let mIdx = 0; mIdx < modelsToTry.length; mIdx++) {
    const model = modelsToTry[mIdx];
    const usedFallback = mIdx > 0;
    let shouldTryNextModel = false;

    for (let kIdx = 0; kIdx < opts.keys.length; kIdx++) {
      const apiKey = opts.keys[(mIdx + kIdx) % opts.keys.length];

      const runOnce = async (disableThinking: boolean) => {
        const ai = opts.createClient(apiKey);
        const config: Record<string, unknown> = {
          systemInstruction: opts.systemInstruction,
          responseMimeType: "application/json",
          responseSchema: opts.responseSchema,
          temperature: opts.temperature ?? 0.2,
          maxOutputTokens: opts.maxOutputTokens ?? 3072,
        };
        if (disableThinking && model.includes("2.5")) {
          config.thinkingConfig = { thinkingBudget: 0 };
        }
        return withTimeout(
          ai.models.generateContent({
            model,
            contents: [{ role: "user", parts: opts.parts }],
            config,
          }),
          timeoutMs,
          model
        );
      };

      try {
        let response;
        try {
          response = await runOnce(true);
        } catch (innerErr) {
          if (isThinkingConfigUnsupportedError(innerErr)) {
            response = await runOnce(false);
          } else {
            throw innerErr;
          }
        }

        const text = response.text?.trim() ?? "";
        if (!text) {
          throw new Error("Empty structured output from Gemini.");
        }
        return { text, modelUsed: model, usedFallback };
      } catch (err) {
        lastError = err;

        if (isHighDemandOrUnavailableError(err) || isModelNotFoundError(err)) {
          shouldTryNextModel = true;
          break;
        }

        if (isQuotaOrRateLimitError(err)) {
          shouldTryNextModel = true;
          continue;
        }

        if (kIdx < opts.keys.length - 1) {
          continue;
        }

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
