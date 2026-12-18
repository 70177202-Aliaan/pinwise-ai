import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { NextResponse } from "next/server";
import {
  BenchAssistRequestSchema,
  BenchAssistResponseSchema,
} from "@/lib/schemas";
import {
  buildFastModelChain,
  collectApiKeys,
  formatHumanGeminiError,
  GeminiFallbackError,
  generateStructuredJson,
} from "@/lib/gemini-server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const BENCH_GEMINI_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    spoken_guidance: { type: Type.STRING },
    visual_observations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    uart_diagnosis: { type: Type.STRING },
    verified_step_ids: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    power_on_safe: { type: Type.BOOLEAN },
  },
  required: [
    "spoken_guidance",
    "visual_observations",
    "uart_diagnosis",
    "verified_step_ids",
    "power_on_safe",
  ],
};

const SYSTEM_INSTRUCTION = `You are PinWise Live Help, a clear and practical hardware bench assistant.
Write everything in plain, easy English with short sentences.

Rules:
1. "spoken_guidance": 2–3 short, calm sentences telling the user what is happening and what to check next (no markdown).
2. "visual_observations": 2–3 short bullet lines describing what you actually see in the photo (or write "No photo attached — answered from your serial logs and question"). Never invent wires.
3. "uart_diagnosis": 1–2 short sentences explaining the root cause shown in the serial log (power drop, missing I2C screen, sensor timeout, or normal output).
4. "verified_step_ids": include ONLY checklist IDs clearly confirmed by the photo/logs; otherwise [].
5. "power_on_safe": false if there is a short circuit, 5V-on-3.3V mistake, brownout loop, or unresolved critical check.`;

export async function POST(request: Request) {
  try {
    const keys = collectApiKeys(request);
    if (keys.length === 0) {
      return NextResponse.json(
        {
          error:
            "No Gemini API key configured yet. Add GEMINI_API_KEY in .env.local or save your own key via the API button.",
          code: "API_KEY_MISSING",
        },
        { status: 503 }
      );
    }

    const body: unknown = await request.json();
    const parsed = BenchAssistRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Please enter a question or capture a photo.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const { question, imageBase64, imageMimeType, uartLogs, blueprintSummary } =
      parsed.data;

    const models = buildFastModelChain(
      process.env.GEMINI_LIVE_MODEL,
      process.env.GEMINI_FALLBACK_MODEL
    );

    const recentLogs = uartLogs.slice(-25);
    const contextBlocks: string[] = [
      `Question:\n${question}`,
      recentLogs.length > 0
        ? `Recent USB Serial Logs:\n${recentLogs.join("\n")}`
        : "USB Serial Logs: (none yet)",
    ];

    if (blueprintSummary) {
      contextBlocks.push(
        `Project: ${blueprintSummary.project_title} (${blueprintSummary.target_mcu})\nSummary: ${blueprintSummary.summary}`,
        blueprintSummary.unresolvedHazards.length > 0
          ? `Open safety checks:\n- ${blueprintSummary.unresolvedHazards.join("\n- ")}`
          : "Open safety checks: None",
        blueprintSummary.checklist.length > 0
          ? `Checklist:\n${blueprintSummary.checklist
              .map((s) => `- [${s.completed ? "DONE" : "OPEN"}] id="${s.id}" : ${s.title}`)
              .join("\n")}`
          : "Checklist: None"
      );
    }

    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [{ text: contextBlocks.join("\n\n") }];

    if (imageBase64) {
      const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");
      const mime =
        imageMimeType && ["image/jpeg", "image/png", "image/webp"].includes(imageMimeType)
          ? imageMimeType
          : "image/jpeg";
      parts.push({
        inlineData: {
          mimeType: mime,
          data: cleanBase64,
        },
      });
    }

    const { text, modelUsed, usedFallback } = await generateStructuredJson({
      keys,
      models,
      createClient: (apiKey) => new GoogleGenAI({ apiKey }),
      systemInstruction: SYSTEM_INSTRUCTION,
      responseSchema: BENCH_GEMINI_SCHEMA,
      parts,
      temperature: 0.25,
      maxOutputTokens: 1536,
      perAttemptTimeoutMs: 12_000,
      contextLabel: "board check",
    });

    let jsonPayload: unknown;
    try {
      jsonPayload = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { error: "The diagnosis output was incomplete. Please try once more." },
        { status: 502 }
      );
    }

    const validated = BenchAssistResponseSchema.safeParse(jsonPayload);
    if (!validated.success) {
      return NextResponse.json(
        { error: "Could not verify the diagnosis format. Please retry." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      diagnostic: validated.data,
      model: modelUsed,
      model_used: modelUsed,
      usedFallback,
    });
  } catch (err) {
    if (err instanceof GeminiFallbackError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.httpStatus }
      );
    }
    const { message, status } = formatHumanGeminiError(err, "board check");
    return NextResponse.json({ error: message }, { status });
  }
}
