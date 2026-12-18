import { z } from "zod";

export const TargetMcuSchema = z.enum([
  "ESP32",
  "STM32",
  "Arduino Uno",
  "Raspberry Pi Pico",
]);

export const ArchitectMcuChoiceSchema = z.enum([
  "Auto",
  "ESP32",
  "STM32",
  "Arduino Uno",
  "Raspberry Pi Pico",
]);

export const BudgetTierSchema = z.enum([
  "Student Low-Cost",
  "Standard Lab",
  "Pro",
]);

export const ComponentModelIdSchema = z.enum([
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
]);

export const ArchitectRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(3, "Tell us what you want to build (at least 3 characters).")
    .max(4000, "Description is too long."),
  targetMcu: ArchitectMcuChoiceSchema.optional().default("Auto"),
  budgetTier: BudgetTierSchema.optional().default("Student Low-Cost"),
  attachment: z
    .object({
      mimeType: z.string().min(3),
      dataBase64: z.string().min(10),
      fileName: z.string().optional(),
    })
    .optional(),
});

export const ArchitectResponseSchema = z.object({
  is_valid_hardware_request: z.boolean(),
  rejection_reason: z.string().optional().default(""),
  project_title: z.string(),
  recommended_mcu: TargetMcuSchema.optional().default("ESP32"),
  summary: z.string(),
  base_risk_score: z.number().min(0).max(100),
  component_models: z.array(ComponentModelIdSchema).optional().default([]),
  components_3d: z.array(ComponentModelIdSchema).optional().default([]),
  hazards: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      severity: z.enum(["critical", "warning", "info"]),
      category: z.string(),
      description: z.string(),
      fix: z.string(),
      affectedPins: z.string(),
      riskPoints: z.number().min(0).max(100),
    })
  ),
  pinout_matrix: z.array(
    z.object({
      componentPin: z.string(),
      mcuPin: z.string(),
      wireColor: z.string(),
      voltage: z.string(),
      signalType: z.string(),
      safetyNote: z.string(),
    })
  ),
  wiring_svg_connections: z
    .array(
      z.object({
        id: z.string(),
        fromComponent: ComponentModelIdSchema,
        fromPin: z.string(),
        toComponent: ComponentModelIdSchema,
        toPin: z.string(),
        wireColor: z.string(),
        signalType: z.enum([
          "PWR",
          "GND",
          "GPIO",
          "PWM",
          "I2C",
          "UART",
          "ANALOG",
          "CTRL",
        ]),
        voltage: z.string(),
        note: z.string(),
        stepOrder: z.number().int().min(1),
      })
    )
    .optional()
    .default([]),
  mermaid_diagram: z.string().optional().default(""),
  bom: z.array(
    z.object({
      part: z.string(),
      quantity: z.string(),
      spec: z.string(),
      category: z.enum(["core", "power", "passive", "wiring"]),
      purpose: z.string(),
      estimated_cost_pkr: z.number().min(0).default(0),
      estimated_cost_usd: z.number().min(0).default(0),
      current_ma: z.number().min(0).default(0),
    })
  ),
  power_budget: z
    .object({
      total_ma_idle: z.number().min(0),
      total_ma_peak: z.number().min(0),
      usb_safe: z.boolean(),
      recommended_battery: z.string(),
      estimated_runtime_hours: z.number().min(0),
    })
    .optional()
    .default({
      total_ma_idle: 120,
      total_ma_peak: 380,
      usb_safe: true,
      recommended_battery: "5V USB / 18650 Pack",
      estimated_runtime_hours: 6,
    }),
  firmware_filename: z.string().optional().default("main.ino"),
  starter_code: z.string().optional().default(""),
  starter_firmware: z
    .object({
      language: z.string(),
      framework: z.string(),
      filename: z.string(),
      code: z.string(),
    })
    .optional(),
  bringup_checklist: z.array(
    z.object({
      id: z.string(),
      order: z.number(),
      title: z.string(),
      instruction: z.string(),
      expectedResult: z.string(),
      powerState: z.enum(["POWER_OFF", "USB_ONLY", "EXTERNAL_POWER"]),
    })
  ),
  viva_questions: z
    .array(
      z.object({
        id: z.string(),
        question: z.string(),
        options: z.array(z.string()).min(2).max(5),
        correctIndex: z.number().int().min(0).max(4),
        explanation: z.string(),
      })
    )
    .optional()
    .default([]),
});

export const BenchAssistRequestSchema = z.object({
  question: z.string().trim().min(1, "Ask a question or click Check My Board.").max(2000),
  imageBase64: z.string().optional(),
  imageMimeType: z.string().optional(),
  uartLogs: z.array(z.string()).max(60).default([]),
  blueprintSummary: z
    .object({
      project_title: z.string(),
      target_mcu: TargetMcuSchema,
      summary: z.string(),
      unresolvedHazards: z.array(z.string()),
      checklist: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          completed: z.boolean(),
        })
      ),
    })
    .optional(),
});

export const BenchAssistResponseSchema = z.object({
  spoken_guidance: z.string(),
  visual_observations: z.array(z.string()),
  uart_diagnosis: z.string(),
  verified_step_ids: z.array(z.string()),
  power_on_safe: z.boolean(),
});
