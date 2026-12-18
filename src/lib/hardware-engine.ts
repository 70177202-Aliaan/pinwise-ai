import type {
  ArchitectBlueprint,
  ComponentModelId,
  ComponentPinDef,
  LibraryPartSpec,
  PartCategory,
  PinRole,
  SafetyHazard,
  TargetMcu,
  UserWire,
  VivaQuestion,
} from "./types";

export const PART_CATEGORIES: PartCategory[] = [
  "Boards",
  "Sensors",
  "Motors",
  "Displays",
  "Power",
];

/**
 * 32-Part Embedded Systems & Robotics Component Library
 * 6 Boards · 8 Sensors · 6 Motors · 6 Displays · 6 Power
 */
export const LIBRARY_PARTS: LibraryPartSpec[] = [
  // ==================== BOARDS (6) ====================
  {
    id: "esp32",
    name: "ESP32 DevKit",
    shortName: "ESP32",
    category: "Boards",
    operatingVoltage: "5V USB / 3.3V Logic",
    logicLevel: "3.3V only (not 5V safe)",
    typicalCurrentMa: 120,
    keyPins: ["3V3", "VIN 5V", "GND", "GPIO5", "GPIO18", "GPIO25", "GPIO34"],
    plainSummary: "Fast Wi-Fi & Bluetooth board great for smart robots and IoT builds.",
    dontFryRule: "Never plug a 5V sensor output into an ESP32 pin. Use a 1kΩ and 2kΩ resistor divider first.",
    pins: [
      { id: "vin", label: "VIN 5V", role: "power5v", voltage: "5V", localPos: [-0.94, 0.24, 1.52] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.94, 0.24, 1.12] },
      { id: "3v3", label: "3V3", role: "power3v3", voltage: "3.3V", localPos: [-0.94, 0.24, -1.42] },
      { id: "gpio25", label: "GPIO25", role: "pwm", voltage: "3.3V", localPos: [-0.94, 0.24, -0.25] },
      { id: "gpio12", label: "GPIO12", role: "strap", voltage: "3.3V", localPos: [-0.94, 0.24, 0.42] },
      { id: "gpio18", label: "GPIO18", role: "gpio3v3", voltage: "3.3V", localPos: [0.94, 0.24, 0.85] },
      { id: "gpio5", label: "GPIO5", role: "gpio3v3", voltage: "3.3V", localPos: [0.94, 0.24, 0.35] },
      { id: "gpio34", label: "GPIO34", role: "analog", voltage: "3.3V", localPos: [0.94, 0.24, -0.45] },
      { id: "sda", label: "SDA/SCL", role: "i2c", voltage: "3.3V", localPos: [0.94, 0.24, -1.08] },
    ],
  },
  {
    id: "stm32",
    name: "STM32 Blue Pill",
    shortName: "STM32",
    category: "Boards",
    operatingVoltage: "5V USB / 3.3V Logic",
    logicLevel: "3.3V CMOS",
    typicalCurrentMa: 65,
    keyPins: ["3V3", "5V", "GND", "PB8 SCL", "PB9 SDA", "PA8 PWM"],
    plainSummary: "Compact, accurate ARM board built for fast sensor reading and smooth motor control.",
    dontFryRule: "Power 3.3V sensors from the 3V3 pin only — never wire them to 5V.",
    pins: [
      { id: "3v3", label: "3V3", role: "power3v3", voltage: "3.3V", localPos: [-0.88, 0.24, -1.1] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.88, 0.24, 0.9] },
      { id: "5v", label: "5V", role: "power5v", voltage: "5V", localPos: [-0.88, 0.24, 1.38] },
      { id: "pb8", label: "PB8 SCL", role: "i2c", voltage: "3.3V", localPos: [0.88, 0.24, -0.6] },
      { id: "pb9", label: "PB9 SDA", role: "i2c", voltage: "3.3V", localPos: [0.88, 0.24, -0.1] },
      { id: "pa8", label: "PA8", role: "gpio3v3", voltage: "3.3V", localPos: [0.88, 0.24, 0.65] },
    ],
  },
  {
    id: "arduino",
    name: "Arduino Uno R3",
    shortName: "Arduino",
    category: "Boards",
    operatingVoltage: "5V USB / 7–12V VIN",
    logicLevel: "5.0V native",
    typicalCurrentMa: 48,
    keyPins: ["5V", "3.3V", "GND", "D5", "D6", "D9 PWM", "A0"],
    plainSummary: "Beginner-friendly 5V board that works directly with most sensors and servos.",
    dontFryRule: "Never power motors or big servos from the 5V pin — use a separate 5V battery or adapter.",
    pins: [
      { id: "5v", label: "5V", role: "power5v", voltage: "5V", localPos: [-1.26, 0.24, 1.22] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-1.26, 0.24, 0.78] },
      { id: "a0", label: "A0", role: "analog", voltage: "5V", localPos: [-1.26, 0.24, -0.45] },
      { id: "d9", label: "D9 PWM", role: "pwm", voltage: "5V", localPos: [1.26, 0.24, 0.72] },
      { id: "d6", label: "D6", role: "gpio5v", voltage: "5V", localPos: [1.26, 0.24, 0.12] },
      { id: "d5", label: "D5", role: "gpio5v", voltage: "5V", localPos: [1.26, 0.24, -0.42] },
    ],
  },
  {
    id: "rpi",
    name: "Raspberry Pi Pico",
    shortName: "Pico",
    category: "Boards",
    operatingVoltage: "5V USB / 3.3V Logic",
    logicLevel: "3.3V strictly",
    typicalCurrentMa: 75,
    keyPins: ["3V3", "VSYS 5V", "GND", "GP4 I2C", "GP15"],
    plainSummary: "Low-cost dual-core board that runs MicroPython or C++ with plenty of pins.",
    dontFryRule: "Pico pins break above 3.6V. Always step down 5V sensors before plugging them in.",
    pins: [
      { id: "vsys", label: "VSYS 5V", role: "power5v", voltage: "5V", localPos: [-1.08, 0.24, 1.4] },
      { id: "3v3", label: "3V3", role: "power3v3", voltage: "3.3V", localPos: [-1.08, 0.24, -1.2] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-1.08, 0.24, 0.7] },
      { id: "gp15", label: "GP15", role: "gpio3v3", voltage: "3.3V", localPos: [1.08, 0.24, 0.75] },
      { id: "gp4", label: "GP4 I2C", role: "i2c", voltage: "3.3V", localPos: [1.08, 0.24, -0.65] },
    ],
  },
  {
    id: "esp8266",
    name: "ESP8266 NodeMCU",
    shortName: "ESP8266",
    category: "Boards",
    operatingVoltage: "5V USB / 3.3V Logic",
    logicLevel: "3.3V only",
    typicalCurrentMa: 90,
    keyPins: ["3V3", "VIN", "GND", "D1 SCL", "D5", "A0"],
    plainSummary: "Budget Wi-Fi board ideal for simple smart switches and room sensors.",
    dontFryRule: "Only connect 3.3V signals to pins, and keep D3/D8 clear during startup.",
    pins: [
      { id: "vin", label: "VIN 5V", role: "power5v", voltage: "5V", localPos: [-0.88, 0.24, 1.28] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.88, 0.24, 0.78] },
      { id: "3v3", label: "3V3", role: "power3v3", voltage: "3.3V", localPos: [-0.88, 0.24, -1.1] },
      { id: "d1", label: "D1 I2C", role: "i2c", voltage: "3.3V", localPos: [0.88, 0.24, -0.4] },
      { id: "d5", label: "D5", role: "gpio3v3", voltage: "3.3V", localPos: [0.88, 0.24, 0.45] },
    ],
  },
  {
    id: "arduino_nano",
    name: "Arduino Nano V3",
    shortName: "Nano",
    category: "Boards",
    operatingVoltage: "5V USB / 7–12V VIN",
    logicLevel: "5.0V native",
    typicalCurrentMa: 35,
    keyPins: ["5V", "GND", "D4", "D9 PWM", "A0"],
    plainSummary: "Tiny breadboard-ready Arduino with the same brain as the Uno.",
    dontFryRule: "The Nano 3.3V pin gives very little power — never run Wi-Fi or radios from it.",
    pins: [
      { id: "5v", label: "5V", role: "power5v", voltage: "5V", localPos: [-0.52, 0.24, 0.9] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.52, 0.24, 0.35] },
      { id: "a0", label: "A0", role: "analog", voltage: "5V", localPos: [-0.52, 0.24, -0.5] },
      { id: "d9", label: "D9 PWM", role: "pwm", voltage: "5V", localPos: [0.52, 0.24, 0.55] },
      { id: "d4", label: "D4", role: "gpio5v", voltage: "5V", localPos: [0.52, 0.24, -0.25] },
    ],
  },

  // ==================== SENSORS (8) ====================
  {
    id: "hcsr04",
    name: "HC-SR04 Ultrasonic",
    shortName: "Ultrasonic",
    category: "Sensors",
    operatingVoltage: "5.0V",
    logicLevel: "5V ECHO output",
    typicalCurrentMa: 15,
    keyPins: ["VCC 5V", "TRIG", "ECHO", "GND"],
    plainSummary: "Measures distance to walls or hands from 2 cm to 4 meters using sound.",
    dontFryRule: "ECHO sends 5V back. On ESP32, STM32, or Pico, add a 1kΩ and 2kΩ resistor divider.",
    pins: [
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.24, 0.08, 0.1] },
      { id: "trig", label: "TRIG", role: "gpio3v3", voltage: "3.3V", localPos: [-0.08, 0.08, 0.1] },
      { id: "echo", label: "ECHO 5V", role: "gpio5vOut", voltage: "5V", localPos: [0.08, 0.08, 0.1] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.24, 0.08, 0.1] },
    ],
  },
  {
    id: "rfid_rc522",
    name: "RFID RC522 Reader",
    shortName: "RFID RC522",
    category: "Sensors",
    operatingVoltage: "3.3V ONLY",
    logicLevel: "3.3V SPI",
    typicalCurrentMa: 26,
    keyPins: ["3.3V", "RST", "GND", "SDA/SS", "SCK", "MOSI"],
    plainSummary: "Reads keycards and key fobs wirelessly for smart locks and attendance.",
    dontFryRule: "Connect strictly to 3.3V power — plugging RC522 into 5V burns the chip immediately.",
    pins: [
      { id: "vcc", label: "3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.52, 0.14, 0.92] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.18, 0.14, 0.92] },
      { id: "sda", label: "SDA/SS", role: "gpio3v3", voltage: "3.3V", localPos: [0.18, 0.14, 0.92] },
      { id: "rst", label: "RST", role: "gpio3v3", voltage: "3.3V", localPos: [0.52, 0.14, 0.92] },
    ],
  },
  {
    id: "soil_dht",
    name: "Soil Moisture Probe",
    shortName: "Soil Probe",
    category: "Sensors",
    operatingVoltage: "3.3V–5V",
    logicLevel: "Analog 0–3.3V",
    typicalCurrentMa: 12,
    keyPins: ["VCC 3.3V", "GND", "AOUT"],
    plainSummary: "Checks how dry or wet plant soil is without rusting in water.",
    dontFryRule: "Power from 3.3V when using ESP32 or Pico so the reading never goes above 3.3V.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.22, 0.14, -0.78] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.0, 0.14, -0.78] },
      { id: "aout", label: "AOUT", role: "analog", voltage: "3.3V", localPos: [0.22, 0.14, -0.78] },
    ],
  },
  {
    id: "dht22",
    name: "DHT22 Temp & Humidity",
    shortName: "DHT22",
    category: "Sensors",
    operatingVoltage: "3.3V–5V",
    logicLevel: "Digital 1-Wire",
    typicalCurrentMa: 3,
    keyPins: ["VCC", "DATA", "GND"],
    plainSummary: "Reads room temperature and air humidity with a single data wire.",
    dontFryRule: "Add a 4.7kΩ pull-up resistor on DATA and wait 2 seconds between readings.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.24, 0.14, 0.56] },
      { id: "data", label: "DATA", role: "gpio3v3", voltage: "3.3V", localPos: [0.0, 0.14, 0.56] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.24, 0.14, 0.56] },
    ],
  },
  {
    id: "mq2_gas",
    name: "MQ-2 Gas & Smoke Sensor",
    shortName: "MQ-2 Gas",
    category: "Sensors",
    operatingVoltage: "5.0V Heater",
    logicLevel: "5V Analog / Digital",
    typicalCurrentMa: 150,
    keyPins: ["VCC 5V", "GND", "DO", "AO"],
    plainSummary: "Detects smoke, LPG, methane, and gas leaks using a heated steel mesh drum.",
    dontFryRule: "Needs 5V for its heater and outputs up to 5V on AO — divide AO down for 3.3V boards.",
    pins: [
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.3, 0.14, 0.58] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.1, 0.14, 0.58] },
      { id: "do", label: "DO 5V", role: "gpio5vOut", voltage: "5V", localPos: [0.1, 0.14, 0.58] },
      { id: "ao", label: "AO 5V", role: "gpio5vOut", voltage: "5V", localPos: [0.3, 0.14, 0.58] },
    ],
  },
  {
    id: "pir_sr501",
    name: "PIR Motion Sensor",
    shortName: "PIR Motion",
    category: "Sensors",
    operatingVoltage: "5V",
    logicLevel: "3.3V Output",
    typicalCurrentMa: 2,
    keyPins: ["VCC 5V", "OUT", "GND"],
    plainSummary: "Spots people walking past using body heat for automatic lights or alarms.",
    dontFryRule: "Power with 5V on VCC (OUT is already 3.3V safe) and give it 30 seconds to warm up.",
    pins: [
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.22, 0.14, 0.62] },
      { id: "out", label: "OUT 3.3V", role: "gpio3v3", voltage: "3.3V", localPos: [0.0, 0.14, 0.62] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.22, 0.14, 0.62] },
    ],
  },
  {
    id: "ir_obstacle",
    name: "IR Obstacle Sensor",
    shortName: "IR Sensor",
    category: "Sensors",
    operatingVoltage: "3.3V–5V",
    logicLevel: "Digital LOW on detect",
    typicalCurrentMa: 20,
    keyPins: ["VCC", "GND", "OUT"],
    plainSummary: "Detects dark lines or nearby objects for line-following robots.",
    dontFryRule: "Power from 3.3V when wired to ESP32 or Pico so OUT stays safely at 3.3V.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.2, 0.14, -0.66] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.0, 0.14, -0.66] },
      { id: "out", label: "OUT", role: "gpio3v3", voltage: "3.3V", localPos: [0.2, 0.14, -0.66] },
    ],
  },
  {
    id: "bmp280",
    name: "BMP280 Weather Sensor",
    shortName: "BMP280",
    category: "Sensors",
    operatingVoltage: "3.3V ONLY",
    logicLevel: "3.3V I2C (0x76)",
    typicalCurrentMa: 2,
    keyPins: ["VCC 3.3V", "GND", "SCL", "SDA"],
    plainSummary: "Measures air pressure, altitude, and temperature over two I2C wires.",
    dontFryRule: "Wire strictly to 3.3V — plugging a bare BMP280 into 5V kills the chip in seconds.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.24, 0.14, 0.44] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.08, 0.14, 0.44] },
      { id: "scl", label: "SCL", role: "i2c", voltage: "3.3V", localPos: [0.08, 0.14, 0.44] },
      { id: "sda", label: "SDA", role: "i2c", voltage: "3.3V", localPos: [0.24, 0.14, 0.44] },
    ],
  },

  // ==================== MOTORS & ACTUATORS (6) ====================
  {
    id: "l298n",
    name: "L298N Motor Driver",
    shortName: "L298N",
    category: "Motors",
    operatingVoltage: "7–12V Battery",
    logicLevel: "3.3V / 5V safe",
    typicalCurrentMa: 85,
    keyPins: ["+12V", "GND", "+5V", "ENA", "IN1–IN4"],
    plainSummary: "Controls speed and direction of two robot wheels using battery power.",
    dontFryRule: "Always connect L298N GND to your board GND or the motors will run wildly.",
    pins: [
      { id: "vm", label: "+12V VM", role: "powerVbat", voltage: "7.4V", localPos: [-0.26, 0.34, 0.66] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.0, 0.34, 0.66] },
      { id: "v5", label: "+5V", role: "power5v", voltage: "5V", localPos: [0.26, 0.34, 0.66] },
      { id: "ena", label: "ENA PWM", role: "pwm", voltage: "3.3V", localPos: [0.58, 0.24, -0.15] },
    ],
  },
  {
    id: "servo",
    name: "SG90 Micro Servo",
    shortName: "SG90 Servo",
    category: "Motors",
    operatingVoltage: "5V",
    logicLevel: "3.3V / 5V PWM",
    typicalCurrentMa: 220,
    keyPins: ["Signal", "5V Red", "GND Brown"],
    plainSummary: "Rotates smoothly to an exact angle (0°–180°) for door latches, lids, and grippers.",
    dontFryRule: "Two or more servos need a separate 5V supply so they do not reboot your board.",
    pins: [
      { id: "sig", label: "PWM SIG", role: "pwm", voltage: "5V", localPos: [-0.36, 0.14, 0.28] },
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.36, 0.14, 0.0] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.36, 0.14, -0.28] },
    ],
  },
  {
    id: "mg996r",
    name: "MG996R Heavy Servo",
    shortName: "MG996R",
    category: "Motors",
    operatingVoltage: "5–6V (High Current)",
    logicLevel: "3.3V / 5V PWM",
    typicalCurrentMa: 500,
    keyPins: ["Signal", "5V Red", "GND Brown"],
    plainSummary: "Strong metal-gear servo built for lifting robot arms and heavy levers.",
    dontFryRule: "Draws up to 2.5A under load — power from a 5V 3A buck converter, never USB.",
    pins: [
      { id: "sig", label: "PWM SIG", role: "pwm", voltage: "5V", localPos: [-0.54, 0.18, 0.3] },
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.54, 0.18, 0.0] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.54, 0.18, -0.3] },
    ],
  },
  {
    id: "relay",
    name: "5V Relay + Mini Water Pump",
    shortName: "Relay + Pump",
    category: "Motors",
    operatingVoltage: "5V External",
    logicLevel: "3.3V / 5V Control",
    typicalCurrentMa: 350,
    keyPins: ["VCC 5V", "GND", "IN", "COM/NO"],
    plainSummary: "Safely turns a mini water pump, fan, or lamp on and off from one board pin.",
    dontFryRule: "Place a 1N4007 diode across the pump wires so turn-off voltage spikes do not reset the board.",
    pins: [
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.72, 0.16, 0.2] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.72, 0.16, 0.0] },
      { id: "in", label: "IN CTRL", role: "gpio3v3", voltage: "3.3V", localPos: [-0.72, 0.16, -0.2] },
    ],
  },
  {
    id: "tt_motor",
    name: "DC Gear Motor + Wheel",
    shortName: "DC Motor",
    category: "Motors",
    operatingVoltage: "3–6V DC",
    logicLevel: "Needs Motor Driver",
    typicalCurrentMa: 280,
    keyPins: ["M+ Lead", "M- Lead"],
    plainSummary: "Geared robot wheel motor for rovers, cars, and conveyor belts.",
    dontFryRule: "Never plug a DC motor directly into a board pin — always use an L298N driver.",
    pins: [
      { id: "mpos", label: "M+", role: "pwm", voltage: "6V", localPos: [0.68, 0.28, 0.14] },
      { id: "mneg", label: "M-", role: "gnd", voltage: "0V", localPos: [0.68, 0.28, -0.14] },
    ],
  },
  {
    id: "a4988",
    name: "A4988 Stepper Driver",
    shortName: "A4988",
    category: "Motors",
    operatingVoltage: "12V Motor / 3.3–5V Logic",
    logicLevel: "3.3V / 5V STEP/DIR",
    typicalCurrentMa: 45,
    keyPins: ["VMOT", "VDD", "GND", "STEP", "DIR"],
    plainSummary: "Moves stepper motors in exact tiny steps for CNC machines and sliders.",
    dontFryRule: "Never unplug a stepper motor while power is ON or the driver chip will burn.",
    pins: [
      { id: "vmot", label: "VMOT", role: "powerVbat", voltage: "12V", localPos: [-0.46, 0.18, 0.56] },
      { id: "vdd", label: "VDD 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.46, 0.18, -0.56] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.46, 0.18, 0.0] },
      { id: "step", label: "STEP", role: "pwm", voltage: "3.3V", localPos: [0.46, 0.18, 0.28] },
      { id: "dir", label: "DIR", role: "gpio3v3", voltage: "3.3V", localPos: [0.46, 0.18, -0.28] },
    ],
  },

  // ==================== DISPLAYS & ALERTS (6) ====================
  {
    id: "oled",
    name: '0.96" OLED Display',
    shortName: "OLED Screen",
    category: "Displays",
    operatingVoltage: "3.3V–5V",
    logicLevel: "3.3V I2C (0x3C)",
    typicalCurrentMa: 25,
    keyPins: ["VCC", "GND", "SCL", "SDA"],
    plainSummary: "Crisp pocket screen for showing live numbers, lock status, or graphs.",
    dontFryRule: "Check VCC and GND labels on your screen — some brands swap the first two pins.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.21, 0.14, -0.52] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.07, 0.14, -0.52] },
      { id: "scl", label: "SCL", role: "i2c", voltage: "3.3V", localPos: [0.07, 0.14, -0.52] },
      { id: "sda", label: "SDA", role: "i2c", voltage: "3.3V", localPos: [0.21, 0.14, -0.52] },
    ],
  },
  {
    id: "lcd1602",
    name: "16x2 I2C LCD Screen",
    shortName: "16x2 LCD",
    category: "Displays",
    operatingVoltage: "5.0V",
    logicLevel: "5V I2C (0x27)",
    typicalCurrentMa: 45,
    keyPins: ["VCC 5V", "GND", "SDA", "SCL"],
    plainSummary: "Classic two-line text display for menus, clocks, and sensor readouts.",
    dontFryRule: "Its I2C backpack pulls wires to 5V — use a level shifter with 3.3V boards.",
    pins: [
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-1.18, 0.16, -0.3] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-1.18, 0.16, -0.1] },
      { id: "sda", label: "SDA 5V", role: "gpio5vOut", voltage: "5V", localPos: [-1.18, 0.16, 0.1] },
      { id: "scl", label: "SCL 5V", role: "gpio5vOut", voltage: "5V", localPos: [-1.18, 0.16, 0.3] },
    ],
  },
  {
    id: "neopixel",
    name: "RGB LED Strip (WS2812B)",
    shortName: "RGB LEDs",
    category: "Displays",
    operatingVoltage: "5.0V",
    logicLevel: "Digital DIN",
    typicalCurrentMa: 200,
    keyPins: ["5V", "DIN", "GND"],
    plainSummary: "Color-changing smart LEDs controlled with just one data pin.",
    dontFryRule: "Add a 330Ω resistor on the DIN wire and keep brightness moderate on USB power.",
    pins: [
      { id: "vcc", label: "5V", role: "power5v", voltage: "5V", localPos: [-0.95, 0.14, 0.14] },
      { id: "din", label: "DIN", role: "pwm", voltage: "5V", localPos: [-0.95, 0.14, 0.0] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.95, 0.14, -0.14] },
    ],
  },
  {
    id: "hc05",
    name: "HC-05 Bluetooth Module",
    shortName: "Bluetooth",
    category: "Displays",
    operatingVoltage: "5V Power",
    logicLevel: "3.3V RX pin",
    typicalCurrentMa: 40,
    keyPins: ["VCC 5V", "GND", "TXD", "RXD"],
    plainSummary: "Lets a phone app talk wirelessly to Arduino or robot controllers.",
    dontFryRule: "Step down Arduino 5V TX to 3.3V using 1kΩ and 2kΩ resistors before HC-05 RXD.",
    pins: [
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.36, 0.14, 0.68] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.12, 0.14, 0.68] },
      { id: "txd", label: "TXD", role: "uart", voltage: "3.3V", localPos: [0.12, 0.14, 0.68] },
      { id: "rxd", label: "RXD 3.3V", role: "uart", voltage: "3.3V", localPos: [0.36, 0.14, 0.68] },
    ],
  },
  {
    id: "nrf24",
    name: "NRF24L01 Wireless Radio",
    shortName: "2.4G Radio",
    category: "Displays",
    operatingVoltage: "3.3V ONLY",
    logicLevel: "3.3V SPI",
    typicalCurrentMa: 15,
    keyPins: ["VCC 3.3V", "GND", "SPI"],
    plainSummary: "Long-range low-power wireless link between two robot controllers.",
    dontFryRule: "Connect strictly to 3.3V and place a 10µF capacitor across VCC and GND.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.28, 0.16, 0.52] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.0, 0.16, 0.52] },
      { id: "spi", label: "SPI", role: "gpio3v3", voltage: "3.3V", localPos: [0.28, 0.16, 0.52] },
    ],
  },
  {
    id: "buzzer",
    name: "Active Piezo Buzzer",
    shortName: "Buzzer",
    category: "Displays",
    operatingVoltage: "3.3V–5V",
    logicLevel: "Digital / Tone",
    typicalCurrentMa: 22,
    keyPins: ["VCC", "I/O", "GND"],
    plainSummary: "Makes clear beeps and alarm tones for locks, gas alerts, and timers.",
    dontFryRule: "Use a buzzer module with a driver transistor or add a 100Ω resistor on the signal pin.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.22, 0.14, 0.52] },
      { id: "io", label: "I/O", role: "pwm", voltage: "3.3V", localPos: [0.0, 0.14, 0.52] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.22, 0.14, 0.52] },
    ],
  },

  // ==================== POWER & WIRING (6) ====================
  {
    id: "breadboard",
    name: "Mini Breadboard (400-pt)",
    shortName: "Breadboard",
    category: "Power",
    operatingVoltage: "Up to 1A max",
    logicLevel: "Shared rails + divider",
    typicalCurrentMa: 0,
    keyPins: ["+5V Rail", "GND Bus", "5V IN", "3.3V OUT"],
    plainSummary: "Snap-in wiring board for linking sensors, resistors, and shared ground wires.",
    dontFryRule: "Keep motor battery wires off the breadboard — use screw terminals for heavy current.",
    pins: [
      { id: "bus5v", label: "+5V Rail", role: "power5v", voltage: "5V", localPos: [-0.62, 0.26, 0.85] },
      { id: "busgnd", label: "GND Bus", role: "gnd", voltage: "0V", localPos: [-0.62, 0.26, -0.85] },
      { id: "divin", label: "DIV 5V", role: "gpio5v", voltage: "5V", localPos: [0.22, 0.26, 0.35] },
      { id: "divout", label: "DIV 3.3V", role: "gpio3v3", voltage: "3.3V", localPos: [0.22, 0.26, -0.35] },
    ],
  },
  {
    id: "lipo",
    name: "7.4V LiPo Battery Pack",
    shortName: "LiPo Pack",
    category: "Power",
    operatingVoltage: "7.4V (8.4V full)",
    logicLevel: "High-current battery",
    typicalCurrentMa: 0,
    keyPins: ["VBAT+ 7.4V", "GND-"],
    plainSummary: "Rechargeable battery pack that powers mobile robots and strong motors.",
    dontFryRule: "Never touch red and black wires together, and never plug 7.4V directly into a 5V pin.",
    pins: [
      { id: "vbat", label: "VBAT+ 7.4V", role: "powerVbat", voltage: "7.4V", localPos: [0.85, 0.2, 0.18] },
      { id: "gnd", label: "GND-", role: "gnd", voltage: "0V", localPos: [0.85, 0.2, -0.18] },
    ],
  },
  {
    id: "buck_5v",
    name: "5V 3A Buck Converter",
    shortName: "5V Buck",
    category: "Power",
    operatingVoltage: "7–24V IN → 5V OUT",
    logicLevel: "Regulated 5V (3A)",
    typicalCurrentMa: 10,
    keyPins: ["IN+", "IN-", "OUT+ 5V", "OUT-"],
    plainSummary: "Efficiently steps battery voltage down to steady 5V for servos and boards.",
    dontFryRule: "Check OUT+ with a meter and turn the screw to 5.0V BEFORE connecting any board.",
    pins: [
      { id: "vin", label: "IN+ VBAT", role: "powerVbat", voltage: "7.4V", localPos: [-0.72, 0.16, 0.28] },
      { id: "gnd_in", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.72, 0.16, -0.28] },
      { id: "vout", label: "OUT+ 5V", role: "power5v", voltage: "5V", localPos: [0.72, 0.16, 0.28] },
      { id: "gnd", label: "OUT GND", role: "gnd", voltage: "0V", localPos: [0.72, 0.16, -0.28] },
    ],
  },
  {
    id: "level_shifter",
    name: "4-Ch Voltage Shifter",
    shortName: "Level Shift",
    category: "Power",
    operatingVoltage: "5V HV / 3.3V LV",
    logicLevel: "Two-way safe",
    typicalCurrentMa: 2,
    keyPins: ["HV 5V", "LV 3.3V", "GND"],
    plainSummary: "Safely translates 5V and 3.3V signals back and forth between boards and sensors.",
    dontFryRule: "Connect HV to 5V, LV to 3.3V, and share GND — never swap the HV and LV sides.",
    pins: [
      { id: "hv", label: "HV 5V", role: "power5v", voltage: "5V", localPos: [-0.46, 0.14, 0.26] },
      { id: "hv1", label: "HV1 5V", role: "gpio5v", voltage: "5V", localPos: [-0.46, 0.14, -0.26] },
      { id: "lv", label: "LV 3.3V", role: "power3v3", voltage: "3.3V", localPos: [0.46, 0.14, 0.26] },
      { id: "lv1", label: "LV1 3.3V", role: "gpio3v3", voltage: "3.3V", localPos: [0.46, 0.14, -0.26] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.0, 0.14, 0.42] },
    ],
  },
  {
    id: "potentiometer",
    name: "10kΩ Control Knob",
    shortName: "10kΩ Knob",
    category: "Power",
    operatingVoltage: "3.3V or 5V",
    logicLevel: "Analog Wiper",
    typicalCurrentMa: 1,
    keyPins: ["VCC", "WIPER", "GND"],
    plainSummary: "Rotary dial for adjusting speed, servo angles, or sensitivity by hand.",
    dontFryRule: "Connect VCC to 3.3V on ESP32/Pico so turning the dial never exceeds 3.3V.",
    pins: [
      { id: "vcc", label: "VCC", role: "power3v3", voltage: "3.3V", localPos: [-0.24, 0.16, 0.56] },
      { id: "wiper", label: "WIPER", role: "analog", voltage: "3.3V", localPos: [0.0, 0.16, 0.56] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.24, 0.16, 0.56] },
    ],
  },
  {
    id: "resistor_div",
    name: "1kΩ / 2kΩ Resistor Divider",
    shortName: "1k/2k Divider",
    category: "Power",
    operatingVoltage: "5V IN → 3.3V OUT",
    logicLevel: "Safe signal drop",
    typicalCurrentMa: 2,
    keyPins: ["5V IN", "3.3V OUT", "GND"],
    plainSummary: "Two cheap resistors that safely lower a 5V sensor wire down to 3.3V.",
    dontFryRule: "Put 1kΩ on the 5V input side and 2kΩ to GND — swapping them drops the signal too low.",
    pins: [
      { id: "in5v", label: "5V IN", role: "gpio5v", voltage: "5V", localPos: [-0.46, 0.16, 0.0] },
      { id: "out3v3", label: "3.3V OUT", role: "gpio3v3", voltage: "3.3V", localPos: [0.46, 0.16, 0.16] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.46, 0.16, -0.16] },
    ],
  },
];

export function getLibraryPart(id: ComponentModelId): LibraryPartSpec {
  return LIBRARY_PARTS.find((c) => c.id === id) ?? LIBRARY_PARTS[0];
}

export function getPinDef(
  compId: ComponentModelId,
  pinId: string
): ComponentPinDef | undefined {
  return getLibraryPart(compId).pins.find((p) => p.id === pinId);
}

export function mcuToModelId(mcu: TargetMcu): ComponentModelId {
  if (mcu === "STM32") return "stm32";
  if (mcu === "Arduino Uno") return "arduino";
  if (mcu === "Raspberry Pi Pico") return "rpi";
  return "esp32";
}

const THREE_VOLT_MCUS = new Set<ComponentModelId>([
  "esp32",
  "stm32",
  "rpi",
  "esp8266",
]);

const ALL_MCUS = new Set<ComponentModelId>([
  "esp32",
  "stm32",
  "arduino",
  "rpi",
  "esp8266",
  "arduino_nano",
]);

const HIGH_CURRENT_ACTUATORS = new Set<ComponentModelId>([
  "servo",
  "mg996r",
  "tt_motor",
  "neopixel",
  "relay",
]);

const FIVE_VOLT_OUT_SENSORS = new Set<ComponentModelId>([
  "hcsr04",
  "mq2_gas",
  "lcd1602",
]);

const STRICT_3V3_PARTS = new Set<ComponentModelId>([
  "rfid_rc522",
  "bmp280",
  "nrf24",
]);

/**
 * 100% Client-Side Deterministic Safety Checker (0 API Calls, Plain English).
 */
export function validateUserWire(
  fromComp: ComponentModelId,
  fromPin: ComponentPinDef,
  toComp: ComponentModelId,
  toPin: ComponentPinDef
): UserWire["hazard"] {
  const roles = [fromPin.role, toPin.role];
  const isPower = (r: PinRole) =>
    r === "power5v" || r === "power3v3" || r === "powerVbat";
  const is3v3Logic = (r: PinRole) =>
    r === "gpio3v3" ||
    r === "i2c" ||
    r === "uart" ||
    r === "analog" ||
    r === "power3v3";

  // 1. Direct Power-to-GND Short Circuit
  if (
    (isPower(fromPin.role) && toPin.role === "gnd") ||
    (isPower(toPin.role) && fromPin.role === "gnd")
  ) {
    return {
      severity: "critical",
      title: "Power wire shorted straight to Ground",
      fix: "Remove this wire right away so power and GND never touch.",
    };
  }

  // 2. Battery connected directly to logic/5V pin
  if (
    (fromPin.role === "powerVbat" && toPin.role !== "powerVbat") ||
    (toPin.role === "powerVbat" && fromPin.role !== "powerVbat")
  ) {
    return {
      severity: "critical",
      title: "7.4V battery connected to low-voltage pin",
      fix: "Connect battery plus only to the motor driver VM or 5V buck input.",
    };
  }

  // 3. 5V Signal or Rail into 3.3V board/sensor
  const has5vOut =
    roles.includes("gpio5vOut") ||
    (roles.includes("power5v") &&
      (roles.includes("gpio3v3") ||
        roles.includes("power3v3") ||
        roles.includes("analog") ||
        roles.includes("i2c") ||
        roles.includes("uart")));
  const has3v3Target = is3v3Logic(fromPin.role) || is3v3Logic(toPin.role);
  const targets3v3Device =
    THREE_VOLT_MCUS.has(fromComp) ||
    THREE_VOLT_MCUS.has(toComp) ||
    STRICT_3V3_PARTS.has(fromComp) ||
    STRICT_3V3_PARTS.has(toComp) ||
    fromComp === "hc05" ||
    toComp === "hc05";

  if (
    (roles.includes("gpio5vOut") && has3v3Target && targets3v3Device) ||
    (has5vOut && has3v3Target)
  ) {
    return {
      severity: "critical",
      title: "5V signal can damage 3.3V pin",
      fix: "Add a 1kΩ and 2kΩ resistor divider or connect to 3.3V power.",
    };
  }

  // 4. Direct DC Motor driven by board pin
  if (
    (fromComp === "tt_motor" && ALL_MCUS.has(toComp) && toPin.role !== "gnd") ||
    (toComp === "tt_motor" && ALL_MCUS.has(fromComp) && fromPin.role !== "gnd")
  ) {
    return {
      severity: "critical",
      title: "Motor connected straight to board pin",
      fix: "Drive the motor through an L298N driver instead of a board pin.",
    };
  }

  // 5. ESP32 Startup Pin Conflict
  if (roles.includes("strap")) {
    return {
      severity: "warning",
      title: "Startup pin GPIO12 can block boot",
      fix: "Move this wire to safe pin GPIO18, GPIO5, or GPIO25 instead.",
    };
  }

  // 6. Heavy motor/servo powered from board 5V pin
  const isActuatorPower =
    (HIGH_CURRENT_ACTUATORS.has(fromComp) && fromPin.role === "power5v") ||
    (HIGH_CURRENT_ACTUATORS.has(toComp) && toPin.role === "power5v");
  const isMcuPower =
    (ALL_MCUS.has(fromComp) &&
      (fromPin.role === "power5v" || fromPin.role === "power3v3")) ||
    (ALL_MCUS.has(toComp) &&
      (toPin.role === "power5v" || toPin.role === "power3v3"));
  if (isActuatorPower && isMcuPower) {
    return {
      severity: "warning",
      title: "Heavy load powered from board 5V",
      fix: "Power servos or pumps from an external 5V supply with shared GND.",
    };
  }

  return null;
}

/**
 * Monotone architectural wire colors (Carbon, Titanium & Silver-Ice palette).
 */
export function pickWireColor(roleA: PinRole, roleB: PinRole): string {
  if (roleA === "gnd" || roleB === "gnd") return "#3F4652";
  if (roleA === "powerVbat" || roleB === "powerVbat") return "#FDA4AF";
  if (roleA === "power5v" || roleB === "power5v") return "#F4F6FA";
  if (roleA === "power3v3" || roleB === "power3v3") return "#C4D5F2";
  if (roleA === "i2c" || roleB === "i2c") return "#94A3B8";
  if (roleA === "pwm" || roleB === "pwm") return "#D4DEE8";
  if (roleA === "gpio5vOut" || roleB === "gpio5vOut") return "#FDA4AF";
  return "#8D95A5";
}

export function checkMissingCommonGround(wires: UserWire[]): boolean {
  if (wires.length === 0) return false;
  const externalPowerComps = new Set<ComponentModelId>([
    "l298n",
    "lipo",
    "relay",
    "buck_5v",
    "a4988",
  ]);
  let hasExternalSignal = false;
  let hasSharedGnd = false;

  for (const w of wires) {
    const involvesMcu = ALL_MCUS.has(w.fromComp) || ALL_MCUS.has(w.toComp);
    const involvesExt =
      externalPowerComps.has(w.fromComp) || externalPowerComps.has(w.toComp);
    if (involvesMcu && involvesExt) {
      if (
        (w.fromPinId === "gnd" || w.fromPinId === "gnd_in") &&
        (w.toPinId === "gnd" || w.toPinId === "gnd_in")
      ) {
        hasSharedGnd = true;
      } else {
        hasExternalSignal = true;
      }
    }
  }
  return hasExternalSignal && !hasSharedGnd;
}

/* ============================================================================
   1-CLICK INSTANT BOARD SWAPPER (0 API CALLS — DETERMINISTIC PIN & VOLTAGE REMAPPING)
   ============================================================================ */

interface BoardPinProfile {
  modelId: ComponentModelId;
  shortName: string;
  bomName: string;
  bomSpec: string;
  costPkr: number;
  costUsd: number;
  currentMa: number;
  is3v3: boolean;
  pins: {
    pwr5v: { id: string; label: string };
    pwr3v3: { id: string; label: string };
    gnd: { id: string; label: string };
    pwm: { id: string; label: string };
    gpioA: { id: string; label: string };
    gpioB: { id: string; label: string };
    analog: { id: string; label: string };
    i2cScl: { id: string; label: string };
    i2cSda: { id: string; label: string };
  };
}

const BOARD_PROFILES: Record<TargetMcu, BoardPinProfile> = {
  ESP32: {
    modelId: "esp32",
    shortName: "ESP32",
    bomName: "ESP32 DevKit",
    bomSpec: "3.3V Wi-Fi / BLE Board",
    costPkr: 1850,
    costUsd: 6.6,
    currentMa: 120,
    is3v3: true,
    pins: {
      pwr5v: { id: "vin", label: "ESP32 VIN (5V)" },
      pwr3v3: { id: "3v3", label: "ESP32 3V3" },
      gnd: { id: "gnd", label: "ESP32 GND" },
      pwm: { id: "gpio25", label: "GPIO25" },
      gpioA: { id: "gpio5", label: "GPIO5" },
      gpioB: { id: "gpio18", label: "GPIO18" },
      analog: { id: "gpio34", label: "GPIO34 (ADC)" },
      i2cScl: { id: "sda", label: "GPIO22 (SCL)" },
      i2cSda: { id: "sda", label: "GPIO21 (SDA)" },
    },
  },
  "Arduino Uno": {
    modelId: "arduino",
    shortName: "Arduino Uno",
    bomName: "Arduino Uno R3",
    bomSpec: "5V Beginner Board",
    costPkr: 1450,
    costUsd: 5.2,
    currentMa: 48,
    is3v3: false,
    pins: {
      pwr5v: { id: "5v", label: "Uno 5V" },
      pwr3v3: { id: "5v", label: "Uno 3.3V" },
      gnd: { id: "gnd", label: "Uno GND" },
      pwm: { id: "d9", label: "D9 (PWM)" },
      gpioA: { id: "d5", label: "D5" },
      gpioB: { id: "d6", label: "D6" },
      analog: { id: "a0", label: "A0 (Analog)" },
      i2cScl: { id: "d5", label: "A5 (SCL)" },
      i2cSda: { id: "d6", label: "A4 (SDA)" },
    },
  },
  STM32: {
    modelId: "stm32",
    shortName: "STM32",
    bomName: "STM32 Blue Pill",
    bomSpec: "3.3V ARM Cortex-M3",
    costPkr: 1350,
    costUsd: 4.8,
    currentMa: 65,
    is3v3: true,
    pins: {
      pwr5v: { id: "5v", label: "STM32 5V" },
      pwr3v3: { id: "3v3", label: "STM32 3V3" },
      gnd: { id: "gnd", label: "STM32 GND" },
      pwm: { id: "pa8", label: "PA8 (PWM)" },
      gpioA: { id: "pa8", label: "PA8" },
      gpioB: { id: "pb9", label: "PB9" },
      analog: { id: "pa8", label: "PA0 (ADC)" },
      i2cScl: { id: "pb8", label: "PB8 (SCL)" },
      i2cSda: { id: "pb9", label: "PB9 (SDA)" },
    },
  },
  "Raspberry Pi Pico": {
    modelId: "rpi",
    shortName: "Pico",
    bomName: "Raspberry Pi Pico",
    bomSpec: "3.3V Dual-Core RP2040",
    costPkr: 1550,
    costUsd: 5.5,
    currentMa: 75,
    is3v3: true,
    pins: {
      pwr5v: { id: "vsys", label: "Pico VSYS (5V)" },
      pwr3v3: { id: "3v3", label: "Pico 3V3" },
      gnd: { id: "gnd", label: "Pico GND" },
      pwm: { id: "gp15", label: "GP15 (PWM)" },
      gpioA: { id: "gp15", label: "GP15" },
      gpioB: { id: "gp4", label: "GP14" },
      analog: { id: "gp15", label: "GP26 (ADC0)" },
      i2cScl: { id: "gp4", label: "GP5 (SCL)" },
      i2cSda: { id: "gp4", label: "GP4 (SDA)" },
    },
  },
};

function mapSignalToBoardPin(
  signalType: string,
  voltage: string,
  profile: BoardPinProfile,
  idx: number
): { id: string; label: string } {
  const sig = signalType.toUpperCase();
  if (sig === "GND") return profile.pins.gnd;
  if (sig === "PWR") {
    return voltage.includes("3.3") ? profile.pins.pwr3v3 : profile.pins.pwr5v;
  }
  if (sig === "PWM") return profile.pins.pwm;
  if (sig === "ANALOG") return profile.pins.analog;
  if (sig === "I2C") return idx % 2 === 0 ? profile.pins.i2cScl : profile.pins.i2cSda;
  return idx % 2 === 0 ? profile.pins.gpioA : profile.pins.gpioB;
}

export function swapBlueprintBoard(
  bp: ArchitectBlueprint,
  nextMcu: TargetMcu
): ArchitectBlueprint {
  if (bp.recommended_mcu === nextMcu && bp.target_mcu === nextMcu) {
    return bp;
  }

  const profile = BOARD_PROFILES[nextMcu];
  const oldMcuId = mcuToModelId(bp.recommended_mcu);
  const newMcuId = profile.modelId;

  const nextComponents: ComponentModelId[] = bp.component_models.map((c) =>
    ALL_MCUS.has(c) ? newMcuId : c
  );
  if (!nextComponents.includes(newMcuId)) {
    nextComponents.unshift(newMcuId);
  }

  const has5vOutSensor = nextComponents.some((c) => FIVE_VOLT_OUT_SENSORS.has(c));
  const hasStrict3v3Part = nextComponents.some((c) => STRICT_3V3_PARTS.has(c));

  const nextConnections = bp.wiring_svg_connections.map((conn, idx) => {
    const fromIsMcu = ALL_MCUS.has(conn.fromComponent) || conn.fromComponent === oldMcuId;
    const toIsMcu = ALL_MCUS.has(conn.toComponent) || conn.toComponent === oldMcuId;
    const mapped = mapSignalToBoardPin(conn.signalType, conn.voltage, profile, idx);

    return {
      ...conn,
      fromComponent: fromIsMcu ? newMcuId : conn.fromComponent,
      fromPin: fromIsMcu ? mapped.id : conn.fromPin,
      toComponent: toIsMcu ? newMcuId : conn.toComponent,
      toPin: toIsMcu ? mapped.id : conn.toPin,
      voltage:
        conn.signalType === "GPIO" || conn.signalType === "PWM" || conn.signalType === "CTRL"
          ? profile.is3v3
            ? "3.3V"
            : "5.0V"
          : conn.voltage,
    };
  });

  const nextPinout = bp.pinout_matrix.map((row, idx) => {
    const isBoardTarget =
      /esp|stm|uno|pico|gpio|pb|pa|gp|d\d|a\d|3v3|vin|5v|gnd/i.test(row.mcuPin);
    if (!isBoardTarget) return row;
    const mapped = mapSignalToBoardPin(row.signalType, row.voltage, profile, idx);
    const needsDividerNote =
      profile.is3v3 && /echo|ao|mq-2|5v/i.test(row.componentPin);
    return {
      ...row,
      mcuPin: needsDividerNote ? `${mapped.label} (via 1k/2k)` : mapped.label,
      voltage:
        row.signalType === "GND"
          ? "0V"
          : row.signalType === "PWR"
            ? row.voltage
            : profile.is3v3
              ? "3.3V"
              : "5.0V",
      safetyNote: needsDividerNote
        ? "Use 1kΩ + 2kΩ divider for 3.3V board"
        : row.safetyNote,
    };
  });

  // Recalculate voltage hazards deterministically for the new board
  const retainedHazards = bp.hazards.filter(
    (h) => !h.id.startsWith("swap-") && !/5v.*3\.3v|strapping|boot-pin/i.test(h.title)
  );
  const nextHazards: SafetyHazard[] = [...retainedHazards];

  if (profile.is3v3 && has5vOutSensor) {
    nextHazards.unshift({
      id: `swap-5v-3v3-${newMcuId}`,
      title: `5V sensor can damage ${profile.shortName} 3.3V pin`,
      severity: "critical",
      category: "Voltage Safety",
      description: `${profile.shortName} pins only accept 3.3V maximum.`,
      fix: "Add a 1kΩ and 2kΩ resistor divider to drop 5V down to 3.3V.",
      affectedPins: `5V Signal → ${profile.pins.gpioB.label}`,
      riskPoints: 32,
    });
  }

  if (!profile.is3v3 && hasStrict3v3Part) {
    nextHazards.unshift({
      id: `swap-3v3-part-${newMcuId}`,
      title: "3.3V module must not connect to Uno 5V",
      severity: "critical",
      category: "Voltage Safety",
      description: "Sensors like RFID RC522 or BMP280 burn if powered from 5V.",
      fix: "Power the sensor from Uno 3.3V and shift data pins down to 3.3V.",
      affectedPins: "Sensor VCC → Uno 3.3V",
      riskPoints: 30,
    });
  }

  if (nextMcu === "ESP32") {
    nextHazards.push({
      id: "swap-esp32-boot",
      title: "Keep ESP32 startup pins clear",
      severity: "warning",
      category: "Pin Choice",
      description: "Wiring loads to GPIO0, GPIO2, or GPIO12 can stop the board booting.",
      fix: "Use safe pins GPIO5, GPIO18, GPIO25, and GPIO34 instead.",
      affectedPins: "GPIO5, GPIO18, GPIO25",
      riskPoints: 10,
    });
  }

  const nextBom = bp.bom.map((item, idx) =>
    idx === 0
      ? {
          ...item,
          part: profile.bomName,
          spec: profile.bomSpec,
          estimated_cost_pkr: profile.costPkr,
          estimated_cost_usd: profile.costUsd,
          current_ma: profile.currentMa,
        }
      : item
  );

  const oldMcuMa = bp.bom[0]?.current_ma ?? 100;
  const deltaMa = profile.currentMa - oldMcuMa;
  const nextPeak = Math.max(40, bp.power_budget.total_ma_peak + deltaMa);
  const nextIdle = Math.max(25, bp.power_budget.total_ma_idle + deltaMa);

  const slug = bp.project_title.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  const ext = nextMcu === "STM32" ? "c" : "ino";
  const nextFilename = `${profile.modelId}_${slug}.${ext}`;
  const boardHeader = `// Board switched to ${nextMcu} (${profile.is3v3 ? "3.3V" : "5V"} logic) — PinWise instant preview\n`;
  const cleanOldCode = bp.starter_code.replace(/^\/\/ Board switched to .*\n/, "");
  const nextCode = `${boardHeader}${cleanOldCode}`;

  const totalRisk = Math.min(
    88,
    Math.max(12, nextHazards.reduce((s, h) => s + h.riskPoints, 0))
  );

  return {
    ...bp,
    recommended_mcu: nextMcu,
    target_mcu: nextMcu,
    base_risk_score: totalRisk,
    component_models: nextComponents,
    components_3d: nextComponents,
    hazards: nextHazards,
    pinout_matrix: nextPinout,
    wiring_svg_connections: nextConnections,
    bom: nextBom,
    power_budget: {
      ...bp.power_budget,
      total_ma_idle: nextIdle,
      total_ma_peak: nextPeak,
      usb_safe: nextPeak <= 480,
    },
    firmware_filename: nextFilename,
    starter_code: nextCode,
    starter_firmware: {
      ...bp.starter_firmware,
      filename: nextFilename,
      code: nextCode,
      framework: nextMcu === "STM32" ? "STM32Cube HAL" : `${nextMcu} Arduino C++`,
    },
  };
}

/* ============================================================================
   DETERMINISTIC LAB CALCULATORS (0 API CALLS)
   ============================================================================ */

export interface ResistorBandColor {
  name: string;
  hex: string;
}

const DIGIT_BANDS: ResistorBandColor[] = [
  { name: "Black", hex: "#1c1917" },
  { name: "Brown", hex: "#78350f" },
  { name: "Red", hex: "#dc2626" },
  { name: "Orange", hex: "#ea580c" },
  { name: "Yellow", hex: "#eab308" },
  { name: "Green", hex: "#16a34a" },
  { name: "Blue", hex: "#2563eb" },
  { name: "Violet", hex: "#7c3aed" },
  { name: "Grey", hex: "#64748b" },
  { name: "White", hex: "#f8fafc" },
];

const E24_BASE = [
  1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9,
  4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1,
];

export function nearestE24Ohms(ohms: number): number {
  if (!Number.isFinite(ohms) || ohms <= 1) return 10;
  const exp = Math.floor(Math.log10(ohms));
  const scaled = ohms / Math.pow(10, exp);
  let best = E24_BASE[0];
  let bestDiff = Infinity;
  for (const val of E24_BASE) {
    const diff = Math.abs(val - scaled);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = val;
    }
  }
  return Math.round(best * Math.pow(10, exp));
}

export function ohmsToFourBands(ohms: number): [
  ResistorBandColor,
  ResistorBandColor,
  ResistorBandColor,
  ResistorBandColor,
] {
  const safe = Math.max(10, Math.min(9_900_000, Math.round(ohms)));
  const str = String(safe);
  const d1 = Number(str[0]) || 1;
  const d2 = Number(str[1]) || 0;
  const multIdx = Math.max(0, Math.min(6, str.length - 2));
  return [
    DIGIT_BANDS[d1],
    DIGIT_BANDS[d2],
    DIGIT_BANDS[multIdx],
    { name: "Gold (±5%)", hex: "#d4af37" },
  ];
}

export function formatOhms(ohms: number): string {
  if (ohms >= 1_000_000)
    return `${(ohms / 1_000_000).toFixed(2).replace(/\.00$/, "")} MΩ`;
  if (ohms >= 1_000)
    return `${(ohms / 1_000).toFixed(2).replace(/\.00$/, "")} kΩ`;
  return `${Math.round(ohms)} Ω`;
}

export function calculateVoltageDivider(
  vin: number,
  r1Ohms: number,
  r2Ohms: number
) {
  const r1 = Math.max(1, r1Ohms);
  const r2 = Math.max(1, r2Ohms);
  const vout = vin * (r2 / (r1 + r2));
  const currentMa = (vin / (r1 + r2)) * 1000;
  return {
    vout: Number(vout.toFixed(2)),
    currentMa: Number(currentMa.toFixed(2)),
    safeFor3v3: vout > 2.4 && vout <= 3.45,
    safeFor5v: vout <= 5.15,
    r1Bands: ohmsToFourBands(r1),
    r2Bands: ohmsToFourBands(r2),
  };
}

export function calculateLedResistor(vs: number, vf: number, targetMa: number) {
  const drop = Math.max(0.1, vs - vf);
  const iAmps = Math.max(0.001, targetMa / 1000);
  const exactOhms = drop / iAmps;
  const standardOhms = nearestE24Ohms(exactOhms);
  const actualMa = (drop / standardOhms) * 1000;
  const powerMw = drop * (actualMa / 1000) * 1000;
  return {
    exactOhms: Math.round(exactOhms),
    standardOhms,
    actualMa: Number(actualMa.toFixed(1)),
    powerMw: Number(powerMw.toFixed(1)),
    bands: ohmsToFourBands(standardOhms),
  };
}

export function calculateBatteryRuntime(
  capacityMah: number,
  idleMa: number,
  peakMa: number,
  peakDutyPct: number,
  efficiencyPct = 85
) {
  const duty = Math.max(0, Math.min(100, peakDutyPct)) / 100;
  const eff = Math.max(50, Math.min(100, efficiencyPct)) / 100;
  const avgMa = Math.max(1, idleMa * (1 - duty) + peakMa * duty);
  const usableMah = Math.max(100, capacityMah) * eff;
  const runtimeHours = usableMah / avgMa;
  return {
    avgMa: Math.round(avgMa),
    runtimeHours: Number(runtimeHours.toFixed(1)),
    usbSafe: peakMa <= 480,
  };
}

export function gradeViva(
  questions: VivaQuestion[],
  answers: Record<string, number>
) {
  const total = questions.length;
  let correct = 0;
  let answered = 0;
  for (const q of questions) {
    if (typeof answers[q.id] === "number") {
      answered++;
      if (answers[q.id] === q.correctIndex) correct++;
    }
  }
  return { correct, answered, total };
}

/* ============================================================================
   LOCALSTORAGE CACHE + BYOK KEY HELPERS
   ============================================================================ */

const CACHE_STORAGE_KEY = "pinwise_architect_cache_v3";
const BYOK_STORAGE_KEY = "pinwise_byok_gemini_key";

export interface CachedProjectEntry {
  key: string;
  blueprint: ArchitectBlueprint;
}

export function makeBlueprintCacheKey(
  description: string,
  targetMcu: string,
  budgetTier: string
): string {
  return `${targetMcu.toLowerCase()}::${budgetTier.toLowerCase()}::${description
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")}`;
}

export function getCachedBlueprint(key: string): ArchitectBlueprint | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, ArchitectBlueprint>;
    return map[key] ?? null;
  } catch {
    return null;
  }
}

export function getAllCachedBlueprints(): CachedProjectEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, ArchitectBlueprint>;
    return Object.entries(map)
      .filter(([, bp]) => bp && typeof bp.project_title === "string")
      .map(([key, blueprint]) => ({ key, blueprint }))
      .reverse();
  } catch {
    return [];
  }
}

export function saveCachedBlueprint(key: string, bp: ArchitectBlueprint): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, ArchitectBlueprint>) : {};
    map[key] = bp;
    const keys = Object.keys(map);
    if (keys.length > 20) {
      delete map[keys[0]];
    }
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function loadUserApiKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(BYOK_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveUserApiKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = key.trim();
    if (!trimmed) {
      window.localStorage.removeItem(BYOK_STORAGE_KEY);
    } else {
      window.localStorage.setItem(BYOK_STORAGE_KEY, trimmed);
    }
  } catch {
    // ignore
  }
}

/* ============================================================================
   ONE-CLICK DOWNLOAD KIT HELPERS
   ============================================================================ */

export function triggerBlobDownload(
  content: BlobPart,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportBomCsv(bp: ArchitectBlueprint) {
  const header = [
    "Part",
    "Quantity",
    "Category",
    "Spec",
    "Current (mA)",
    "Est. Price (PKR)",
    "Est. Price (USD)",
    "Purpose",
  ];
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = bp.bom.map((b) =>
    [
      b.part,
      b.quantity,
      b.category,
      b.spec,
      b.current_ma,
      b.estimated_cost_pkr,
      b.estimated_cost_usd.toFixed(2),
      b.purpose,
    ]
      .map(esc)
      .join(",")
  );
  const totalPkr = bp.bom.reduce((s, b) => s + b.estimated_cost_pkr, 0);
  const totalUsd = bp.bom.reduce((s, b) => s + b.estimated_cost_usd, 0);
  rows.push(
    [
      "TOTAL",
      "",
      "",
      "",
      bp.power_budget.total_ma_peak,
      totalPkr,
      totalUsd.toFixed(2),
      "Estimated kit total",
    ]
      .map(esc)
      .join(",")
  );
  const slug = bp.project_title.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  triggerBlobDownload(
    [header.join(","), ...rows].join("\n"),
    `${slug}_parts.csv`,
    "text/csv;charset=utf-8"
  );
}

export function exportSvgAsPng(svgElement: SVGSVGElement, filename: string) {
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(svgElement);
  const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const vb = svgElement.viewBox.baseVal;
    const w = (vb?.width || svgElement.clientWidth || 920) * scale;
    const h = (vb?.height || svgElement.clientHeight || 520) * scale;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#050608";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((blob) => {
        if (blob) {
          const pngUrl = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = pngUrl;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
        }
      }, "image/png");
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
