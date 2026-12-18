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
]);

export const ArchitectRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(4, "Please describe your hardware project.")
    .max(5000),
  targetMcu: ArchitectMcuChoiceSchema.default("Auto"),
  budgetTier: BudgetTierSchema.default("Student Low-Cost"),
  attachment: z
    .object({
      mimeType: z.string().min(3).max(120),
      dataBase64: z.string().min(10).max(14_000_000),
      fileName: z.string().max(200).optional(),
    })
    .optional(),
});

export const SafetyHazardSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  severity: z.enum(["critical", "warning", "info"]),
  category: z.string().min(1),
  description: z.string().min(1),
  fix: z.string().min(1),
  affectedPins: z.string().min(1),
  riskPoints: z.number().min(0).max(100),
});

export const PinoutRowSchema = z.object({
  componentPin: z.string().min(1),
  mcuPin: z.string().min(1),
  wireColor: z.string().min(1),
  voltage: z.string().min(1),
  signalType: z.string().min(1),
  safetyNote: z.string(),
});

export const WiringSvgConnectionSchema = z.object({
  id: z.string().min(1),
  fromComponent: ComponentModelIdSchema,
  fromPin: z.string().min(1),
  toComponent: ComponentModelIdSchema,
  toPin: z.string().min(1),
  wireColor: z.string().min(1),
  signalType: z.enum(["PWR", "GND", "GPIO", "PWM", "I2C", "UART", "ANALOG", "CTRL"]),
  voltage: z.string().min(1),
  note: z.string(),
  stepOrder: z.number().int().min(1),
});

export const BomItemSchema = z.object({
  part: z.string().min(1),
  quantity: z.string().min(1),
  spec: z.string().min(1),
  category: z.enum(["core", "power", "passive", "wiring"]),
  purpose: z.string().min(1),
  estimated_cost_pkr: z.number().min(0),
  estimated_cost_usd: z.number().min(0),
  current_ma: z.number().min(0),
});

export const PowerBudgetSchema = z.object({
  total_ma_idle: z.number().min(0),
  total_ma_peak: z.number().min(0),
  usb_safe: z.boolean(),
  recommended_battery: z.string().min(1),
  estimated_runtime_hours: z.number().min(0),
});

export const ChecklistStepSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().min(1),
  title: z.string().min(1),
  instruction: z.string().min(1),
  expectedResult: z.string().min(1),
  powerState: z.enum(["POWER_OFF", "USB_ONLY", "EXTERNAL_POWER"]),
});

export const VivaQuestionSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).max(5),
  correctIndex: z.number().int().min(0).max(4),
  explanation: z.string().min(1),
});

export const ArchitectResponseSchema = z.object({
  is_valid_hardware_request: z.boolean(),
  rejection_reason: z.string().optional(),
  project_title: z.string(),
  recommended_mcu: TargetMcuSchema,
  target_mcu: TargetMcuSchema.optional(),
  summary: z.string(),
  base_risk_score: z.number().min(0).max(100),
  component_models: z.array(ComponentModelIdSchema).default(["esp32", "breadboard"]),
  hazards: z.array(SafetyHazardSchema),
  pinout_matrix: z.array(PinoutRowSchema),
  wiring_svg_connections: z.array(WiringSvgConnectionSchema).default([]),
  mermaid_diagram: z.string(),
  bom: z.array(BomItemSchema),
  power_budget: PowerBudgetSchema,
  firmware_filename: z.string(),
  starter_code: z.string(),
  starter_firmware: z
    .object({
      language: z.string(),
      framework: z.string(),
      filename: z.string(),
      code: z.string(),
    })
    .optional(),
  bringup_checklist: z.array(ChecklistStepSchema),
  viva_questions: z.array(VivaQuestionSchema).default([]),
});

export const BenchAssistRequestSchema = z.object({
  question: z.string().trim().min(1, "Please ask a diagnostic question.").max(2000),
  imageBase64: z.string().max(10_000_000).optional(),
  imageMimeType: z.string().max(60).optional(),
  uartLogs: z.array(z.string()).max(25).default([]),
  blueprintSummary: z
    .object({
      project_title: z.string(),
      target_mcu: z.string(),
      summary: z.string(),
      unresolvedHazards: z.array(z.string()).default([]),
      checklist: z
        .array(
          z.object({
            id: z.string(),
            title: z.string(),
            completed: z.boolean(),
          })
        )
        .default([]),
    })
    .optional(),
});

export const BenchAssistResponseSchema = z.object({
  spoken_guidance: z.string().min(1),
  visual_observations: z.array(z.string()),
  uart_diagnosis: z.string().min(1),
  verified_step_ids: z.array(z.string()),
  power_on_safe: z.boolean(),
});
