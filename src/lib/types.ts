export type TargetMcu =
  | "ESP32"
  | "STM32"
  | "Arduino Uno"
  | "Raspberry Pi Pico";

export type ArchitectMcuChoice = "Auto" | TargetMcu;

export type BudgetTier = "Student Low-Cost" | "Standard Lab" | "Pro";

export type PartCategory =
  | "MCUs"
  | "Sensors"
  | "Motors/Drivers"
  | "Displays/Comms"
  | "Power/Passives";

export type ComponentModelId =
  // MCUs (6)
  | "esp32"
  | "stm32"
  | "arduino"
  | "rpi"
  | "esp8266"
  | "arduino_nano"
  // Sensors (8)
  | "hcsr04"
  | "soil_dht"
  | "dht22"
  | "bmp280"
  | "mpu6050"
  | "pir_sr501"
  | "ir_obstacle"
  | "ldr_module"
  // Motors/Drivers (6)
  | "l298n"
  | "servo"
  | "mg996r"
  | "relay"
  | "tt_motor"
  | "a4988"
  // Displays/Comms (6)
  | "oled"
  | "lcd1602"
  | "neopixel"
  | "hc05"
  | "nrf24"
  | "buzzer"
  // Power/Passives (6)
  | "breadboard"
  | "lipo"
  | "buck_5v"
  | "level_shifter"
  | "potentiometer"
  | "resistor_div";

export type StudioTab = "architect" | "bench3d" | "live" | "signoff";

export type ArchitectSubTab = "audit" | "circuit" | "pinout" | "bom" | "firmware";

export type Bench3DMode = "orbit" | "guided" | "wire";

export type HazardSeverity = "critical" | "warning" | "info";

export interface SafetyHazard {
  id: string;
  title: string;
  severity: HazardSeverity;
  category: string;
  description: string;
  fix: string;
  affectedPins: string;
  riskPoints: number;
}

export interface PinoutRow {
  componentPin: string;
  mcuPin: string;
  wireColor: string;
  voltage: string;
  signalType: string;
  safetyNote: string;
}

export interface WiringSvgConnection {
  id: string;
  fromComponent: ComponentModelId;
  fromPin: string;
  toComponent: ComponentModelId;
  toPin: string;
  wireColor: string;
  signalType: "PWR" | "GND" | "GPIO" | "PWM" | "I2C" | "UART" | "ANALOG" | "CTRL";
  voltage: string;
  note: string;
  stepOrder: number;
}

export interface BomItem {
  part: string;
  quantity: string;
  spec: string;
  category: "core" | "power" | "passive" | "wiring";
  purpose: string;
  estimated_cost_pkr: number;
  estimated_cost_usd: number;
  current_ma: number;
}

export interface PowerBudget {
  total_ma_idle: number;
  total_ma_peak: number;
  usb_safe: boolean;
  recommended_battery: string;
  estimated_runtime_hours: number;
}

export interface ChecklistStep {
  id: string;
  order: number;
  title: string;
  instruction: string;
  expectedResult: string;
  powerState: "POWER_OFF" | "USB_ONLY" | "EXTERNAL_POWER";
}

export interface VivaQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ArchitectBlueprint {
  is_valid_hardware_request: boolean;
  rejection_reason?: string;
  project_title: string;
  recommended_mcu: TargetMcu;
  target_mcu: TargetMcu;
  budget_tier?: BudgetTier;
  summary: string;
  base_risk_score: number;
  component_models: ComponentModelId[];
  hazards: SafetyHazard[];
  pinout_matrix: PinoutRow[];
  wiring_svg_connections: WiringSvgConnection[];
  mermaid_diagram: string;
  bom: BomItem[];
  power_budget: PowerBudget;
  firmware_filename: string;
  starter_code: string;
  starter_firmware: {
    language: string;
    framework: string;
    filename: string;
    code: string;
  };
  bringup_checklist: ChecklistStep[];
  viva_questions: VivaQuestion[];
}

export type PinRole =
  | "power5v"
  | "power3v3"
  | "powerVbat"
  | "gnd"
  | "gpio3v3"
  | "gpio5v"
  | "gpio5vOut"
  | "strap"
  | "i2c"
  | "uart"
  | "pwm"
  | "analog";

export interface ComponentPinDef {
  id: string;
  label: string;
  role: PinRole;
  voltage: string;
  localPos: [number, number, number];
}

export interface LibraryPartSpec {
  id: ComponentModelId;
  name: string;
  shortName: string;
  category: PartCategory;
  operatingVoltage: string;
  logicLevel: string;
  typicalCurrentMa: number;
  keyPins: string[];
  dontFryRule: string;
  pins: ComponentPinDef[];
}

export interface UserWire {
  id: string;
  fromComp: ComponentModelId;
  fromPinId: string;
  fromPinLabel: string;
  toComp: ComponentModelId;
  toPinId: string;
  toPinLabel: string;
  color: string;
  hazard: {
    severity: "critical" | "warning";
    title: string;
    fix: string;
  } | null;
}

export interface SerialLogEntry {
  id: string;
  timestamp: string;
  text: string;
  level: "info" | "warn" | "error" | "system" | "success";
}

export interface BenchDiagnostic {
  id: string;
  createdAt: string;
  question: string;
  hadImage: boolean;
  spoken_guidance: string;
  visual_observations: string[];
  uart_diagnosis: string;
  verified_step_ids: string[];
  power_on_safe: boolean;
}

export interface FaultPreset {
  id: string;
  label: string;
  shortTag: string;
  description: string;
  lines: { text: string; level: SerialLogEntry["level"] }[];
}

export interface DemoPreset {
  id: string;
  label: string;
  shortTag: string;
  mcu: TargetMcu;
  description: string;
  sampleBlueprint: ArchitectBlueprint;
}

export interface ApiStatus {
  configured: boolean;
  keyCount: number;
  architectModel: string;
  liveModel: string;
  fallbackModel: string;
}

/* Minimal ambient types for Chrome Web Serial API and Web Speech API */
export interface SerialPortLike {
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
}

export interface NavigatorWithSerial extends Navigator {
  serial?: {
    requestPort(): Promise<SerialPortLike>;
  };
}

export interface SpeechRecognitionEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;
