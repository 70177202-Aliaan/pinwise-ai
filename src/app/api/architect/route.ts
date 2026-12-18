import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { NextResponse } from "next/server";
import {
  ArchitectRequestSchema,
  ArchitectResponseSchema,
} from "@/lib/schemas";
import {
  collectApiKeys,
  formatHumanGeminiError,
  GeminiFallbackError,
  generateStructuredJson,
} from "@/lib/gemini-server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const ALLOWED_ATTACHMENT_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const COMPONENT_ENUM = [
  "esp32",
  "stm32",
  "arduino",
  "rpi",
  "esp8266",
  "arduino_nano",
  "hcsr04",
  "soil_dht",
  "dht22",
  "bmp280",
  "mpu6050",
  "pir_sr501",
  "ir_obstacle",
  "ldr_module",
  "l298n",
  "servo",
  "mg996r",
  "relay",
  "tt_motor",
  "a4988",
  "oled",
  "lcd1602",
  "neopixel",
  "hc05",
  "nrf24",
  "buzzer",
  "breadboard",
  "lipo",
  "buck_5v",
  "level_shifter",
  "potentiometer",
  "resistor_div",
];

const ARCHITECT_GEMINI_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    is_valid_hardware_request: { type: Type.BOOLEAN },
    rejection_reason: { type: Type.STRING },
    project_title: { type: Type.STRING },
    recommended_mcu: {
      type: Type.STRING,
      enum: ["ESP32", "STM32", "Arduino Uno", "Raspberry Pi Pico"],
    },
    summary: { type: Type.STRING },
    base_risk_score: { type: Type.NUMBER },
    component_models: {
      type: Type.ARRAY,
      items: { type: Type.STRING, enum: COMPONENT_ENUM },
    },
    hazards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          severity: { type: Type.STRING, enum: ["critical", "warning", "info"] },
          category: { type: Type.STRING },
          description: { type: Type.STRING },
          fix: { type: Type.STRING },
          affectedPins: { type: Type.STRING },
          riskPoints: { type: Type.NUMBER },
        },
        required: [
          "id",
          "title",
          "severity",
          "category",
          "description",
          "fix",
          "affectedPins",
          "riskPoints",
        ],
      },
    },
    pinout_matrix: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          componentPin: { type: Type.STRING },
          mcuPin: { type: Type.STRING },
          wireColor: { type: Type.STRING },
          voltage: { type: Type.STRING },
          signalType: { type: Type.STRING },
          safetyNote: { type: Type.STRING },
        },
        required: [
          "componentPin",
          "mcuPin",
          "wireColor",
          "voltage",
          "signalType",
          "safetyNote",
        ],
      },
    },
    wiring_svg_connections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          fromComponent: { type: Type.STRING, enum: COMPONENT_ENUM },
          fromPin: { type: Type.STRING },
          toComponent: { type: Type.STRING, enum: COMPONENT_ENUM },
          toPin: { type: Type.STRING },
          wireColor: { type: Type.STRING },
          signalType: {
            type: Type.STRING,
            enum: ["PWR", "GND", "GPIO", "PWM", "I2C", "UART", "ANALOG", "CTRL"],
          },
          voltage: { type: Type.STRING },
          note: { type: Type.STRING },
          stepOrder: { type: Type.INTEGER },
        },
        required: [
          "id",
          "fromComponent",
          "fromPin",
          "toComponent",
          "toPin",
          "wireColor",
          "signalType",
          "voltage",
          "note",
          "stepOrder",
        ],
      },
    },
    mermaid_diagram: { type: Type.STRING },
    bom: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          part: { type: Type.STRING },
          quantity: { type: Type.STRING },
          spec: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ["core", "power", "passive", "wiring"],
          },
          purpose: { type: Type.STRING },
          estimated_cost_pkr: { type: Type.NUMBER },
          estimated_cost_usd: { type: Type.NUMBER },
          current_ma: { type: Type.NUMBER },
        },
        required: [
          "part",
          "quantity",
          "spec",
          "category",
          "purpose",
          "estimated_cost_pkr",
          "estimated_cost_usd",
          "current_ma",
        ],
      },
    },
    power_budget: {
      type: Type.OBJECT,
      properties: {
        total_ma_idle: { type: Type.NUMBER },
        total_ma_peak: { type: Type.NUMBER },
        usb_safe: { type: Type.BOOLEAN },
        recommended_battery: { type: Type.STRING },
        estimated_runtime_hours: { type: Type.NUMBER },
      },
      required: [
        "total_ma_idle",
        "total_ma_peak",
        "usb_safe",
        "recommended_battery",
        "estimated_runtime_hours",
      ],
    },
    firmware_filename: { type: Type.STRING },
    starter_code: { type: Type.STRING },
    bringup_checklist: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          order: { type: Type.INTEGER },
          title: { type: Type.STRING },
          instruction: { type: Type.STRING },
          expectedResult: { type: Type.STRING },
          powerState: {
            type: Type.STRING,
            enum: ["POWER_OFF", "USB_ONLY", "EXTERNAL_POWER"],
          },
        },
        required: [
          "id",
          "order",
          "title",
          "instruction",
          "expectedResult",
          "powerState",
        ],
      },
    },
    viva_questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          question: { type: Type.STRING },
          options: { type: Type.ARRAY, items: { type: Type.STRING } },
          correctIndex: { type: Type.INTEGER },
          explanation: { type: Type.STRING },
        },
        required: ["id", "question", "options", "correctIndex", "explanation"],
      },
    },
  },
  required: [
    "is_valid_hardware_request",
    "project_title",
    "recommended_mcu",
    "summary",
    "base_risk_score",
    "component_models",
    "hazards",
    "pinout_matrix",
    "wiring_svg_connections",
    "mermaid_diagram",
    "bom",
    "power_budget",
    "firmware_filename",
    "starter_code",
    "bringup_checklist",
    "viva_questions",
  ],
};

const SYSTEM_INSTRUCTION = `You are PinWise, a senior embedded-systems and robotics lab architect.
Analyze the user's plain-English hardware project description, target MCU (or "Auto" where you pick the best board for their budget and requirements), and budget tier.

GUARDRAIL:
- If the request is NOT a genuine electronics, robotics, circuit, PCB, sensor, actuator, or embedded build, set "is_valid_hardware_request": false, explain concisely in "rejection_reason", and return empty arrays / safe minimal strings. Do NOT hallucinate a circuit.

ENGINEERING RIGOR (when valid):
1. Choose "recommended_mcu" (honoring the user's choice unless "Auto", where you pick the best board for beginners/cost).
2. Populate "component_models" with 3–5 matching modular 3D IDs from ["esp32","stm32","arduino","rpi","breadboard","hcsr04","l298n","servo","oled","relay","soil_dht","lipo"] (always including the MCU model + breadboard + relevant peripherals).
3. Catch real magic-smoke traps: 5V-into-3.3V logic mismatches, missing common grounds, ESP32 boot-strap traps (GPIO0/2/12/15), servo/pump overcurrent on MCU 5V, missing flyback diodes, and I2C pull-ups.
4. Provide realistic BOM entries with "estimated_cost_pkr" (~280 PKR/USD), "estimated_cost_usd", and per-part "current_ma" (include overlooked resistors, caps, diodes, buck converters, jumpers).
5. Compute realistic "power_budget" ("usb_safe": true only if total_ma_peak <= 480).
6. Produce clean "wiring_svg_connections" ordered by stepOrder (1..N) and a valid Mermaid flowchart starting with "flowchart LR" (quote labels like A["Label"], no markdown code fences).
7. Generate minimal compilable "starter_code" + "firmware_filename", 4–6 ordered "bringup_checklist" steps starting with POWER_OFF, and EXACTLY 3 circuit-specific multiple-choice "viva_questions" (4 options each, 0-based correctIndex, clear explanation).`;

export async function POST(request: Request) {
  try {
    const keys = collectApiKeys(request);
    if (keys.length === 0) {
      return NextResponse.json(
        {
          error:
            "No Gemini API key configured. Use any of the 5 instant zero-API presets, add GEMINI_API_KEY to .env.local, or save your own free key in API Settings (top-bar gear).",
          code: "API_KEY_MISSING",
        },
        { status: 503 }
      );
    }

    const body: unknown = await request.json();
    const parsed = ArchitectRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid request payload.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const { description, targetMcu, budgetTier, attachment } = parsed.data;
    if (attachment && !ALLOWED_ATTACHMENT_MIMES.has(attachment.mimeType)) {
      return NextResponse.json(
        {
          error: "Unsupported attachment format. Upload PNG, JPEG, WEBP, or PDF.",
          code: "INVALID_ATTACHMENT",
        },
        { status: 400 }
      );
    }

    const models = Array.from(
      new Set(
        [
          process.env.GEMINI_ARCHITECT_MODEL || "gemini-2.5-flash",
          process.env.GEMINI_FALLBACK_MODEL || "gemini-2.5-flash-lite",
          "gemini-2.5-flash",
          "gemini-2.5-flash-lite",
          "gemini-2.0-flash",
        ].filter(Boolean)
      )
    );

    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [
      {
        text: `Target MCU Preference: ${
          targetMcu === "Auto" ? "Auto-Pick Best Board (Beginner Mode)" : targetMcu
        }\nBudget Tier: ${budgetTier}\n\nProject Description:\n${description}${
          attachment?.fileName ? `\n\nAttached datasheet/photo: ${attachment.fileName}` : ""
        }`,
      },
    ];

    if (attachment) {
      const cleanBase64 = attachment.dataBase64.replace(/^data:[^;]+;base64,/, "");
      parts.push({
        inlineData: {
          mimeType: attachment.mimeType,
          data: cleanBase64,
        },
      });
    }

    const { text, modelUsed, usedFallback } = await generateStructuredJson({
      keys,
      models,
      createClient: (apiKey) => new GoogleGenAI({ apiKey }),
      systemInstruction: SYSTEM_INSTRUCTION,
      responseSchema: ARCHITECT_GEMINI_SCHEMA,
      parts,
      temperature: 0.2,
      maxOutputTokens: 4096,
      perAttemptTimeoutMs: 18_000,
      contextLabel: "Pre-Build Architect audit",
    });

    let jsonPayload: unknown;
    try {
      jsonPayload = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { error: "Gemini returned malformed JSON. Please retry the audit." },
        { status: 502 }
      );
    }

    const validated = ArchitectResponseSchema.safeParse(jsonPayload);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Audit output failed schema verification. Please try again.",
          details: validated.error.issues[0]?.message,
        },
        { status: 502 }
      );
    }

    const d = validated.data;
    const normalized = {
      ...d,
      target_mcu: d.recommended_mcu,
      budget_tier: budgetTier,
      starter_firmware: d.starter_firmware ?? {
        language: d.firmware_filename.endsWith(".c") ? "c" : "cpp",
        framework: d.recommended_mcu === "STM32" ? "STM32Cube HAL" : "Arduino C++",
        filename: d.firmware_filename || "main.ino",
        code: d.starter_code || "",
      },
    };

    return NextResponse.json({
      blueprint: normalized,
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
      "Pre-Build Architect audit"
    );
    return NextResponse.json({ error: message }, { status });
  }
}
