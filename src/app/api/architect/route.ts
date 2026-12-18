import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { NextResponse } from "next/server";
import {
  ArchitectRequestSchema,
  ArchitectResponseSchema,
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
  "rfid_rc522",
  "soil_dht",
  "dht22",
  "mq2_gas",
  "pir_sr501",
  "ir_obstacle",
  "bmp280",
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
    components_3d: {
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
    "components_3d",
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

const SYSTEM_INSTRUCTION = `You are PinWise, a friendly hardware engineer who explains electronics in clear, simple, everyday English.

GUARDRAIL:
- If the request is NOT a real electronics, sensor, robotics, or microcontroller project, set "is_valid_hardware_request": false, explain politely in "rejection_reason", and return empty arrays.

KEEP IT COMPACT, FAST & PLAIN ENGLISH:
1. Pick "recommended_mcu" (honor user's choice unless "Auto", where you pick the best board).
2. Populate BOTH "component_models" AND "components_3d" with the exact matching 3–6 IDs from the enum (e.g., use "rfid_rc522" for RFID, "mq2_gas" for gas/smoke, "hcsr04" for ultrasonic, "soil_dht" for soil, "relay" for relay/pump, "servo" for servo, "oled" for OLED, "buzzer" for buzzer, plus the MCU and "breadboard").
3. Return 2–4 real safety checks in "hazards". Keep EVERY title to 4–7 simple words and EVERY "fix" to <= 14 plain words (no jargon). Catch real mistakes: 5V into 3.3V pins, missing shared ground, motor/pump diodes, USB power limits.
4. Keep "summary" to 1 plain sentence.
5. Provide 5–8 clean "pinout_matrix" rows and matching "wiring_svg_connections" ordered 1..N.
6. Provide a short valid Mermaid flowchart starting with "flowchart LR" (quote labels like A["Label"], no markdown fences).
7. Keep "starter_code" clean, working, and compact (under 40 lines).
8. Provide 3–4 short "bringup_checklist" steps starting with POWER_OFF and EXACTLY 3 plain-English multiple-choice "viva_questions" (4 options each, 0-based correctIndex).`;

export async function POST(request: Request) {
  try {
    const keys = collectApiKeys(request);
    if (keys.length === 0) {
      return NextResponse.json(
        {
          error:
            "No Gemini API key configured yet. Try any sample project below, or add your own free key via the API button.",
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
          error: parsed.error.issues[0]?.message || "Please enter a short hardware idea.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const { description, targetMcu, budgetTier, attachment } = parsed.data;
    if (attachment && !ALLOWED_ATTACHMENT_MIMES.has(attachment.mimeType)) {
      return NextResponse.json(
        {
          error: "Please upload a PNG, JPEG, WEBP, or PDF file.",
          code: "INVALID_ATTACHMENT",
        },
        { status: 400 }
      );
    }

    const models = buildFastModelChain(
      process.env.GEMINI_ARCHITECT_MODEL,
      process.env.GEMINI_FALLBACK_MODEL
    );

    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [
      {
        text: `Board choice: ${
          targetMcu === "Auto" ? "Auto-pick best board" : targetMcu
        }\nProject idea:\n${description}${
          attachment?.fileName ? `\n\nAttached file: ${attachment.fileName}` : ""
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
      maxOutputTokens: 3584,
      perAttemptTimeoutMs: 12_000,
      contextLabel: "blueprint build",
    });

    let jsonPayload: unknown;
    try {
      jsonPayload = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { error: "The model returned incomplete output. Please click Build once more." },
        { status: 502 }
      );
    }

    const validated = ArchitectResponseSchema.safeParse(jsonPayload);
    if (!validated.success) {
      return NextResponse.json(
        {
          error: "Could not verify the blueprint format. Please try again.",
          details: validated.error.issues[0]?.message,
        },
        { status: 502 }
      );
    }

    const d = validated.data;
    const mergedModels =
      d.components_3d && d.components_3d.length > 0
        ? d.components_3d
        : d.component_models;

    const normalized = {
      ...d,
      target_mcu: d.recommended_mcu,
      budget_tier: budgetTier,
      component_models: mergedModels,
      components_3d: mergedModels,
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
    const { message, status } = formatHumanGeminiError(err, "blueprint build");
    return NextResponse.json({ error: message }, { status });
  }
}
