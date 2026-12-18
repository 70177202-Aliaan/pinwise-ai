import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { NextResponse } from "next/server";
import {
  BenchAssistRequestSchema,
  BenchAssistResponseSchema,
} from "@/lib/schemas";
import {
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

const SYSTEM_INSTRUCTION = `You are PinWise Live Bench Co-Pilot, an on-demand robotics lab debugging assistant.
You receive a student's question, optionally a single JPEG board snapshot, up to 25 recent USB UART lines, and the current blueprint/checklist.

Rules:
1. Keep "spoken_guidance" concise (2–4 sentences), direct, and easy to hear via Text-to-Speech (no raw markdown).
2. In "visual_observations", list 2–4 grounded observations from the attached snapshot (or honestly state "No snapshot attached — analysis based on UART logs and prompt"). Never invent wires you cannot see.
3. In "uart_diagnosis", identify the exact root cause in the UART logs (BROWNOUT_RESET, I2C NACK/AF at 0x3C, HC-SR04 timeout / floating GND, or normal telemetry) and the next probe step.
4. In "verified_step_ids", include ONLY checklist IDs clearly verified by the logs/snapshot; otherwise [].
5. Set "power_on_safe": false if any short, 5V-into-3.3V hazard, brownout loop, or unresolved critical hazard exists.`;

export async function POST(request: Request) {
  try {
    const keys = collectApiKeys(request);
    if (keys.length === 0) {
      return NextResponse.json(
        {
          error:
            "No Gemini API key configured. Add GEMINI_API_KEY to .env.local or save your own free key via API Settings (top-bar gear).",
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
          error: parsed.error.issues[0]?.message || "Invalid bench assist payload.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const { question, imageBase64, imageMimeType, uartLogs, blueprintSummary } =
      parsed.data;

    const models = Array.from(
      new Set(
        [
          process.env.GEMINI_LIVE_MODEL || "gemini-2.5-flash",
          process.env.GEMINI_FALLBACK_MODEL || "gemini-2.5-flash-lite",
          "gemini-2.5-flash",
          "gemini-2.5-flash-lite",
          "gemini-2.0-flash",
        ].filter(Boolean)
      )
    );

    const recentLogs = uartLogs.slice(-25);
    const contextBlocks: string[] = [
      `Student Question:\n${question}`,
      recentLogs.length > 0
        ? `Last ${recentLogs.length} UART Serial Log Lines:\n${recentLogs.join("\n")}`
        : "UART Serial Logs: (none captured yet)",
    ];

    if (blueprintSummary) {
      contextBlocks.push(
        `Active Blueprint: ${blueprintSummary.project_title} (${blueprintSummary.target_mcu})\nSummary: ${blueprintSummary.summary}`,
        blueprintSummary.unresolvedHazards.length > 0
          ? `Unresolved Safety Hazards:\n- ${blueprintSummary.unresolvedHazards.join("\n- ")}`
          : "Unresolved Safety Hazards: None",
        blueprintSummary.checklist.length > 0
          ? `Bring-Up Checklist:\n${blueprintSummary.checklist
              .map((s) => `- [${s.completed ? "DONE" : "OPEN"}] id="${s.id}" : ${s.title}`)
              .join("\n")}`
          : "Bring-Up Checklist: None"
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
      maxOutputTokens: 2048,
      perAttemptTimeoutMs: 15_000,
      contextLabel: "Live Bench Co-Pilot analysis",
    });

    let jsonPayload: unknown;
    try {
      jsonPayload = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { error: "Diagnostic response was not valid JSON. Please retry." },
        { status: 502 }
      );
    }

    const validated = BenchAssistResponseSchema.safeParse(jsonPayload);
    if (!validated.success) {
      return NextResponse.json(
        { error: "Diagnostic output failed schema validation." },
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
    const { message, status } = formatHumanGeminiError(
      err,
      "Live Bench Co-Pilot analysis"
    );
    return NextResponse.json({ error: message }, { status });
  }
}
