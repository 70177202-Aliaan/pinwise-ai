import type {
  ArchitectBlueprint,
  ComponentModelId,
  ComponentPinDef,
  LibraryPartSpec,
  PartCategory,
  PinRole,
  TargetMcu,
  UserWire,
  VivaQuestion,
} from "./types";

export const PART_CATEGORIES: PartCategory[] = [
  "MCUs",
  "Sensors",
  "Motors/Drivers",
  "Displays/Comms",
  "Power/Passives",
];

/**
 * 32-Part Embedded Systems & Robotics Component Library
 * 6 MCUs · 8 Sensors · 6 Motors/Drivers · 6 Displays/Comms · 6 Power/Passives
 */
export const LIBRARY_PARTS: LibraryPartSpec[] = [
  // ==================== MCUs (6) ====================
  {
    id: "esp32",
    name: "ESP32-S3 DevKit",
    shortName: "ESP32-S3",
    category: "MCUs",
    operatingVoltage: "5V USB / 3.3V Core",
    logicLevel: "3.3V CMOS (Not 5V tolerant)",
    typicalCurrentMa: 120,
    keyPins: ["3V3", "5V/VIN", "GND", "GPIO5", "GPIO18", "GPIO25", "GPIO34 (ADC)"],
    dontFryRule:
      "Never drive 5V signals (like HC-SR04 ECHO) directly into ESP32 GPIOs — use a 1kΩ / 2kΩ voltage divider. Avoid strapping pins GPIO0, GPIO2, GPIO12, and GPIO15.",
    pins: [
      { id: "vin", label: "VIN 5V", role: "power5v", voltage: "5V", localPos: [-0.94, 0.24, 1.52] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.94, 0.24, 1.12] },
      { id: "3v3", label: "3V3", role: "power3v3", voltage: "3.3V", localPos: [-0.94, 0.24, -1.42] },
      { id: "gpio25", label: "GPIO25 PWM", role: "pwm", voltage: "3.3V", localPos: [-0.94, 0.24, -0.25] },
      { id: "gpio12", label: "GPIO12 STRAP", role: "strap", voltage: "3.3V", localPos: [-0.94, 0.24, 0.42] },
      { id: "gpio18", label: "GPIO18", role: "gpio3v3", voltage: "3.3V", localPos: [0.94, 0.24, 0.85] },
      { id: "gpio5", label: "GPIO5", role: "gpio3v3", voltage: "3.3V", localPos: [0.94, 0.24, 0.35] },
      { id: "gpio34", label: "GPIO34 ADC", role: "analog", voltage: "3.3V", localPos: [0.94, 0.24, -0.45] },
      { id: "sda", label: "SDA/SCL", role: "i2c", voltage: "3.3V", localPos: [0.94, 0.24, -1.08] },
    ],
  },
  {
    id: "stm32",
    name: "STM32 Nucleo-64",
    shortName: "STM32F4",
    category: "MCUs",
    operatingVoltage: "5V ST-LINK / 3.3V Core",
    logicLevel: "3.3V (Selected FT 5V pins)",
    typicalCurrentMa: 85,
    keyPins: ["CN6 3V3", "CN6 GND", "PB8 SCL", "PB9 SDA", "PA2/PA3 USART2", "PA8 PWM"],
    dontFryRule:
      "Bare BMP280/OLED breakouts without an LDO must connect strictly to 3V3 — never 5V. Do not wire peripherals onto ST-LINK VCP pins PA2/PA3.",
    pins: [
      { id: "3v3", label: "3V3", role: "power3v3", voltage: "3.3V", localPos: [-1.18, 0.24, -1.1] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-1.18, 0.24, 0.9] },
      { id: "5v", label: "5V", role: "power5v", voltage: "5V", localPos: [-1.18, 0.24, 1.38] },
      { id: "pb8", label: "PB8 SCL", role: "i2c", voltage: "3.3V", localPos: [1.18, 0.24, -0.6] },
      { id: "pb9", label: "PB9 SDA", role: "i2c", voltage: "3.3V", localPos: [1.18, 0.24, -0.1] },
      { id: "pa8", label: "PA8 GPIO", role: "gpio3v3", voltage: "3.3V", localPos: [1.18, 0.24, 0.65] },
    ],
  },
  {
    id: "arduino",
    name: "Arduino Uno R3",
    shortName: "Arduino Uno",
    category: "MCUs",
    operatingVoltage: "5V USB / 7–12V VIN",
    logicLevel: "5.0V TTL",
    typicalCurrentMa: 48,
    keyPins: ["5V", "3.3V", "GND", "D3/D5/D6/D9 PWM", "A0–A3 ADC", "A4/A5 I2C"],
    dontFryRule:
      "Never power DC motors, relays, or multiple servos from the Uno 5V pin (500mA USB polyfuse blows immediately). Use an external 5V buck converter + shared GND.",
    pins: [
      { id: "5v", label: "5V", role: "power5v", voltage: "5V", localPos: [-1.26, 0.24, 1.22] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-1.26, 0.24, 0.78] },
      { id: "a0", label: "A0–A3", role: "analog", voltage: "5V", localPos: [-1.26, 0.24, -0.45] },
      { id: "d9", label: "D9 PWM", role: "pwm", voltage: "5V", localPos: [1.26, 0.24, 0.72] },
      { id: "d6", label: "D6 GPIO", role: "gpio5v", voltage: "5V", localPos: [1.26, 0.24, 0.12] },
      { id: "d5", label: "D5 GPIO", role: "gpio5v", voltage: "5V", localPos: [1.26, 0.24, -0.42] },
    ],
  },
  {
    id: "rpi",
    name: "Raspberry Pi Pico",
    shortName: "RPi Pico",
    category: "MCUs",
    operatingVoltage: "5V VSYS / 3.3V Core",
    logicLevel: "3.3V CMOS (Zero 5V tolerance)",
    typicalCurrentMa: 95,
    keyPins: ["3V3", "VSYS 5V", "GND", "GP0/GP1 UART", "GP4/GP5 I2C", "GP14–GP17 PWM"],
    dontFryRule:
      "RP2040 GPIOs have zero 5V tolerance and latch up destructively above 3.6V. Always level-shift 5V sensors before connecting.",
    pins: [
      { id: "vsys", label: "VSYS 5V", role: "power5v", voltage: "5V", localPos: [-1.28, 0.24, 1.4] },
      { id: "3v3", label: "3V3", role: "power3v3", voltage: "3.3V", localPos: [-1.28, 0.24, -1.2] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-1.28, 0.24, 0.7] },
      { id: "gp15", label: "GP15 GPIO", role: "gpio3v3", voltage: "3.3V", localPos: [1.28, 0.24, 0.75] },
      { id: "gp4", label: "GP4 I2C", role: "i2c", voltage: "3.3V", localPos: [1.28, 0.24, -0.65] },
    ],
  },
  {
    id: "esp8266",
    name: "ESP8266 NodeMCU v3",
    shortName: "ESP8266",
    category: "MCUs",
    operatingVoltage: "5V USB / 3.3V Core",
    logicLevel: "3.3V CMOS (1.0V raw ADC)",
    typicalCurrentMa: 90,
    keyPins: ["3V3", "VIN", "GND", "D1 SCL", "D2 SDA", "A0 (Max 3.3V)"],
    dontFryRule:
      "Pulling D8 (GPIO15) HIGH or D3 (GPIO0) LOW at reset prevents boot. Only a single 10-bit ADC channel (A0) exists — never feed >3.3V into A0.",
    pins: [
      { id: "vin", label: "VIN 5V", role: "power5v", voltage: "5V", localPos: [-0.88, 0.24, 1.28] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.88, 0.24, 0.78] },
      { id: "3v3", label: "3V3", role: "power3v3", voltage: "3.3V", localPos: [-0.88, 0.24, -1.1] },
      { id: "d1", label: "D1 I2C", role: "i2c", voltage: "3.3V", localPos: [0.88, 0.24, -0.4] },
      { id: "d5", label: "D5 GPIO", role: "gpio3v3", voltage: "3.3V", localPos: [0.88, 0.24, 0.45] },
    ],
  },
  {
    id: "arduino_nano",
    name: "Arduino Nano V3",
    shortName: "Nano V3",
    category: "MCUs",
    operatingVoltage: "5V USB / 7–12V VIN",
    logicLevel: "5.0V TTL",
    typicalCurrentMa: 35,
    keyPins: ["5V", "GND", "VIN", "D3/D5/D9 PWM", "A4/A5 I2C", "A0–A7 ADC"],
    dontFryRule:
      "Nano's onboard 3.3V output from the FTDI/CH340 chip supplies only ~50mA — never power Wi-Fi, NRF24, or sensors drawing >40mA from Nano 3V3.",
    pins: [
      { id: "5v", label: "5V", role: "power5v", voltage: "5V", localPos: [-0.52, 0.24, 0.9] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.52, 0.24, 0.35] },
      { id: "a0", label: "A0 ADC", role: "analog", voltage: "5V", localPos: [-0.52, 0.24, -0.5] },
      { id: "d9", label: "D9 PWM", role: "pwm", voltage: "5V", localPos: [0.52, 0.24, 0.55] },
      { id: "d4", label: "D4 GPIO", role: "gpio5v", voltage: "5V", localPos: [0.52, 0.24, -0.25] },
    ],
  },

  // ==================== SENSORS (8) ====================
  {
    id: "hcsr04",
    name: "HC-SR04 Ultrasonic",
    shortName: "HC-SR04",
    category: "Sensors",
    operatingVoltage: "5.0V DC",
    logicLevel: "5V ECHO Output",
    typicalCurrentMa: 15,
    keyPins: ["VCC (5V)", "TRIG", "ECHO (5V Out!)", "GND"],
    dontFryRule:
      "ECHO swings to 5.0V! Connecting ECHO straight to an ESP32/STM32/Pi 3.3V pin damages the GPIO ESD diode. Always insert a 1kΩ series + 2kΩ pull-down divider.",
    pins: [
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.24, 0.08, 0.1] },
      { id: "trig", label: "TRIG", role: "gpio3v3", voltage: "3.3V", localPos: [-0.08, 0.08, 0.1] },
      { id: "echo", label: "ECHO 5V", role: "gpio5vOut", voltage: "5V", localPos: [0.08, 0.08, 0.1] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.24, 0.08, 0.1] },
    ],
  },
  {
    id: "soil_dht",
    name: "Capacitive Soil Moisture",
    shortName: "Soil Probe",
    category: "Sensors",
    operatingVoltage: "3.3V–5V",
    logicLevel: "Analog 0–3.0V",
    typicalCurrentMa: 12,
    keyPins: ["VCC (3.3V)", "GND", "AOUT (Analog)"],
    dontFryRule:
      "Power capacitive soil sensors from 3.3V when wired to ESP32/STM32 ADC pins — powering from 5V lets AOUT exceed 3.3V and saturate or stress the ADC input.",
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
    operatingVoltage: "3.3V–5.5V",
    logicLevel: "Open-Drain 1-Wire",
    typicalCurrentMa: 3,
    keyPins: ["VCC", "DATA (4.7kΩ–10kΩ Pull-up)", "GND"],
    dontFryRule:
      "Bare 4-pin DHT22 sensors require a 4.7kΩ–10kΩ pull-up resistor between DATA and VCC (3.3V on ESP32). Never sample faster than once every 2 seconds.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.24, 0.14, 0.56] },
      { id: "data", label: "DATA", role: "gpio3v3", voltage: "3.3V", localPos: [0.0, 0.14, 0.56] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.24, 0.14, 0.56] },
    ],
  },
  {
    id: "bmp280",
    name: "BMP280 Barometric I2C",
    shortName: "BMP280",
    category: "Sensors",
    operatingVoltage: "3.3V STRICT",
    logicLevel: "3.3V I2C / SPI (0x76)",
    typicalCurrentMa: 1,
    keyPins: ["VCC (3.3V ONLY)", "GND", "SCL", "SDA"],
    dontFryRule:
      "Most purple GY-BMP280 breakouts have NO voltage regulator! Feeding 5V into VCC destroys the Bosch MEMS sensor permanently within seconds.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.24, 0.14, 0.44] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.08, 0.14, 0.44] },
      { id: "scl", label: "SCL", role: "i2c", voltage: "3.3V", localPos: [0.08, 0.14, 0.44] },
      { id: "sda", label: "SDA", role: "i2c", voltage: "3.3V", localPos: [0.24, 0.14, 0.44] },
    ],
  },
  {
    id: "mpu6050",
    name: "MPU-6050 6-DOF IMU",
    shortName: "MPU-6050",
    category: "Sensors",
    operatingVoltage: "3.3V–5V (Onboard LDO)",
    logicLevel: "3.3V I2C (0x68)",
    typicalCurrentMa: 4,
    keyPins: ["VCC", "GND", "SCL", "SDA", "INT"],
    dontFryRule:
      "I2C lines pull up to 3.3V internally; tie AD0 to GND for address 0x68 or 3.3V for 0x69. Avoid routing IMU I2C wires next to high-current motor PWM cables.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.36, 0.14, 0.48] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.12, 0.14, 0.48] },
      { id: "scl", label: "SCL", role: "i2c", voltage: "3.3V", localPos: [0.12, 0.14, 0.48] },
      { id: "sda", label: "SDA", role: "i2c", voltage: "3.3V", localPos: [0.36, 0.14, 0.48] },
    ],
  },
  {
    id: "pir_sr501",
    name: "HC-SR501 PIR Motion",
    shortName: "HC-SR501",
    category: "Sensors",
    operatingVoltage: "5V–12V DC",
    logicLevel: "3.3V Digital OUT",
    typicalCurrentMa: 2,
    keyPins: ["VCC (5V)", "OUT (3.3V High)", "GND"],
    dontFryRule:
      "PIR module needs 5V on VCC for its internal 3.3V LDO to regulate cleanly, but OUT is natively 3.3V safe. Allow 30–60s warm-up before reading.",
    pins: [
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.22, 0.14, 0.62] },
      { id: "out", label: "OUT 3.3V", role: "gpio3v3", voltage: "3.3V", localPos: [0.0, 0.14, 0.62] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.22, 0.14, 0.62] },
    ],
  },
  {
    id: "ir_obstacle",
    name: "IR Obstacle / Line Sensor",
    shortName: "IR Sensor",
    category: "Sensors",
    operatingVoltage: "3.3V–5V DC",
    logicLevel: "Active-LOW Digital OUT",
    typicalCurrentMa: 20,
    keyPins: ["VCC", "GND", "OUT (Active LOW)"],
    dontFryRule:
      "Power the LM393 comparator from 3.3V when connecting OUT to an ESP32/STM32/Pi, otherwise OUT swings to 5V through the comparator pull-up.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.2, 0.14, -0.66] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.0, 0.14, -0.66] },
      { id: "out", label: "OUT", role: "gpio3v3", voltage: "3.3V", localPos: [0.2, 0.14, -0.66] },
    ],
  },
  {
    id: "ldr_module",
    name: "LDR Photoresistor Module",
    shortName: "LDR Light",
    category: "Sensors",
    operatingVoltage: "3.3V–5V DC",
    logicLevel: "Analog AO / Digital DO",
    typicalCurrentMa: 15,
    keyPins: ["VCC", "GND", "DO", "AO"],
    dontFryRule:
      "Match VCC strictly to your MCU's ADC reference (3.3V on ESP32/Pico, 5V on Arduino Uno) so AO never clips or overdrives the ADC pin.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.24, 0.14, -0.58] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.08, 0.14, -0.58] },
      { id: "do", label: "DO", role: "gpio3v3", voltage: "3.3V", localPos: [0.08, 0.14, -0.58] },
      { id: "ao", label: "AO", role: "analog", voltage: "3.3V", localPos: [0.24, 0.14, -0.58] },
    ],
  },

  // ==================== MOTORS / DRIVERS (6) ====================
  {
    id: "l298n",
    name: "L298N Dual H-Bridge",
    shortName: "L298N",
    category: "Motors/Drivers",
    operatingVoltage: "6–12V VM / 5V Reg",
    logicLevel: "3.3V–5V Inputs (VIH 2.3V)",
    typicalCurrentMa: 85,
    keyPins: ["+12V VM", "GND (Common!)", "+5V Out", "ENA/ENB PWM", "IN1–IN4"],
    dontFryRule:
      "Always tie L298N GND to MCU GND (star ground). Remove the onboard 5V regulator jumper if battery exceeds 12V, and place a 470µF cap across VM/GND.",
    pins: [
      { id: "vm", label: "+12V VM", role: "powerVbat", voltage: "7.4V", localPos: [-0.26, 0.34, 0.66] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.0, 0.34, 0.66] },
      { id: "v5", label: "+5V Out", role: "power5v", voltage: "5V", localPos: [0.26, 0.34, 0.66] },
      { id: "ena", label: "ENA PWM", role: "pwm", voltage: "3.3V", localPos: [0.58, 0.24, -0.15] },
    ],
  },
  {
    id: "servo",
    name: "SG90 Micro Servo",
    shortName: "SG90 Servo",
    category: "Motors/Drivers",
    operatingVoltage: "4.8–6.0V DC",
    logicLevel: "3.3V / 5V 50Hz PWM",
    typicalCurrentMa: 220,
    keyPins: ["PWM (Orange)", "VCC 5V (Red)", "GND (Brown)"],
    dontFryRule:
      "Stall current reaches 650mA+ per servo. Power 2+ servos from a dedicated 5V buck converter with a 1000µF cap, never from an MCU 5V header.",
    pins: [
      { id: "sig", label: "PWM SIG", role: "pwm", voltage: "5V", localPos: [-0.36, 0.14, 0.28] },
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.36, 0.14, 0.0] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.36, 0.14, -0.28] },
    ],
  },
  {
    id: "mg996r",
    name: "MG996R Metal-Gear Servo",
    shortName: "MG996R",
    category: "Motors/Drivers",
    operatingVoltage: "4.8–7.2V DC",
    logicLevel: "3.3V / 5V 50Hz PWM",
    typicalCurrentMa: 500,
    keyPins: ["PWM (Orange)", "VCC 5–6V (Red)", "GND (Brown)"],
    dontFryRule:
      "MG996R draws up to 2.5A at stall! Never route power through a breadboard or USB — use a 5A buck converter and thick 18–20 AWG power leads.",
    pins: [
      { id: "sig", label: "PWM SIG", role: "pwm", voltage: "5V", localPos: [-0.54, 0.18, 0.3] },
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.54, 0.18, 0.0] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.54, 0.18, -0.3] },
    ],
  },
  {
    id: "relay",
    name: "5V Opto Relay Module",
    shortName: "5V Relay",
    category: "Motors/Drivers",
    operatingVoltage: "5.0V Coil",
    logicLevel: "3.3V/5V Opto-IN",
    typicalCurrentMa: 75,
    keyPins: ["VCC 5V", "GND", "IN Signal", "COM / NO / NC"],
    dontFryRule:
      "Inductive DC pumps and solenoids create >60V back-EMF spikes on turn-off. Place a 1N4007 flyback diode across DC loads and isolate mains AC completely.",
    pins: [
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.72, 0.16, 0.2] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.72, 0.16, 0.0] },
      { id: "in", label: "IN CTRL", role: "gpio3v3", voltage: "3.3V", localPos: [-0.72, 0.16, -0.2] },
    ],
  },
  {
    id: "tt_motor",
    name: "TT Dual-Shaft Gear Motor",
    shortName: "TT Motor",
    category: "Motors/Drivers",
    operatingVoltage: "3V–6V DC",
    logicLevel: "Driven via H-Bridge only",
    typicalCurrentMa: 250,
    keyPins: ["M+ Terminal", "M- Terminal"],
    dontFryRule:
      "Never drive a DC motor directly from an MCU GPIO pin (max 20–40mA). Always drive through an L298N/TB6612FNG H-bridge and solder a 0.1µF ceramic cap across terminals.",
    pins: [
      { id: "mpos", label: "M+", role: "pwm", voltage: "6V", localPos: [0.68, 0.28, 0.14] },
      { id: "mneg", label: "M-", role: "gnd", voltage: "0V", localPos: [0.68, 0.28, -0.14] },
    ],
  },
  {
    id: "a4988",
    name: "A4988 Stepper Driver",
    shortName: "A4988",
    category: "Motors/Drivers",
    operatingVoltage: "8–35V VMOT / 3.3–5V VDD",
    logicLevel: "3.3V / 5V STEP & DIR",
    typicalCurrentMa: 45,
    keyPins: ["VMOT", "VDD", "GND", "STEP", "DIR", "1A/1B/2A/2B"],
    dontFryRule:
      "NEVER disconnect a stepper motor while VMOT is energized — inductive kickback destroys the A4988 instantly. Always place a 100µF cap across VMOT/GND and tune VREF.",
    pins: [
      { id: "vmot", label: "VMOT", role: "powerVbat", voltage: "12V", localPos: [-0.46, 0.18, 0.56] },
      { id: "vdd", label: "VDD 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.46, 0.18, -0.56] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.46, 0.18, 0.0] },
      { id: "step", label: "STEP", role: "pwm", voltage: "3.3V", localPos: [0.46, 0.18, 0.28] },
      { id: "dir", label: "DIR", role: "gpio3v3", voltage: "3.3V", localPos: [0.46, 0.18, -0.28] },
    ],
  },

  // ==================== DISPLAYS / COMMS (6) ====================
  {
    id: "oled",
    name: '0.96" I2C OLED (SSD1306)',
    shortName: '0.96" OLED',
    category: "Displays/Comms",
    operatingVoltage: "3.3V–5V",
    logicLevel: "3.3V I2C (0x3C)",
    typicalCurrentMa: 28,
    keyPins: ["VCC", "GND", "SCL", "SDA"],
    dontFryRule:
      "Check silkscreen pin order carefully — some SSD1306 modules use GND-VCC-SCL-SDA while others use VCC-GND-SCL-SDA. Reversing polarity blows the charge pump immediately.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.21, 0.14, -0.52] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.07, 0.14, -0.52] },
      { id: "scl", label: "SCL", role: "i2c", voltage: "3.3V", localPos: [0.07, 0.14, -0.52] },
      { id: "sda", label: "SDA", role: "i2c", voltage: "3.3V", localPos: [0.21, 0.14, -0.52] },
    ],
  },
  {
    id: "lcd1602",
    name: "16x2 I2C LCD (PCF8574)",
    shortName: "16x2 LCD",
    category: "Displays/Comms",
    operatingVoltage: "5.0V DC",
    logicLevel: "5V I2C (0x27 / 0x3F)",
    typicalCurrentMa: 45,
    keyPins: ["VCC 5V", "GND", "SDA", "SCL"],
    dontFryRule:
      "The PCF8574 backpack pulls SDA/SCL up to 5V! Use a bidirectional I2C level shifter before attaching a 16x2 LCD to a 3.3V ESP32 or Raspberry Pi Pico.",
    pins: [
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-1.18, 0.16, -0.3] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-1.18, 0.16, -0.1] },
      { id: "sda", label: "SDA 5V", role: "gpio5vOut", voltage: "5V", localPos: [-1.18, 0.16, 0.1] },
      { id: "scl", label: "SCL 5V", role: "gpio5vOut", voltage: "5V", localPos: [-1.18, 0.16, 0.3] },
    ],
  },
  {
    id: "neopixel",
    name: "WS2812B 8-LED Strip",
    shortName: "WS2812B",
    category: "Displays/Comms",
    operatingVoltage: "5.0V DC",
    logicLevel: "5V DIN (3.3V–5V threshold)",
    typicalCurrentMa: 240,
    keyPins: ["5V", "DIN (330Ω Series)", "GND"],
    dontFryRule:
      "Each RGB LED draws up to 60mA at full white (480mA for 8 LEDs). Always place a 330Ω–470Ω resistor on DIN and a 1000µF cap across 5V/GND before power-on.",
    pins: [
      { id: "vcc", label: "5V", role: "power5v", voltage: "5V", localPos: [-0.95, 0.14, 0.14] },
      { id: "din", label: "DIN", role: "pwm", voltage: "5V", localPos: [-0.95, 0.14, 0.0] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.95, 0.14, -0.14] },
    ],
  },
  {
    id: "hc05",
    name: "HC-05 Bluetooth UART",
    shortName: "HC-05 BT",
    category: "Displays/Comms",
    operatingVoltage: "3.6V–6V VCC",
    logicLevel: "3.3V UART RXD (STRICT!)",
    typicalCurrentMa: 40,
    keyPins: ["VCC 5V", "GND", "TXD", "RXD (3.3V Max!)"],
    dontFryRule:
      "HC-05 VCC accepts 5V, but its RXD input is strictly 3.3V! Always use a 1kΩ / 2kΩ voltage divider from Arduino 5V TX to HC-05 RXD.",
    pins: [
      { id: "vcc", label: "VCC 5V", role: "power5v", voltage: "5V", localPos: [-0.36, 0.14, 0.68] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.12, 0.14, 0.68] },
      { id: "txd", label: "TXD", role: "uart", voltage: "3.3V", localPos: [0.12, 0.14, 0.68] },
      { id: "rxd", label: "RXD 3.3V", role: "uart", voltage: "3.3V", localPos: [0.36, 0.14, 0.68] },
    ],
  },
  {
    id: "nrf24",
    name: "NRF24L01+ 2.4GHz Radio",
    shortName: "NRF24L01",
    category: "Displays/Comms",
    operatingVoltage: "3.3V STRICT (Max 3.6V)",
    logicLevel: "5V-Tolerant SPI",
    typicalCurrentMa: 15,
    keyPins: ["VCC (3.3V ONLY!)", "GND", "CE", "CSN", "SCK/MOSI/MISO"],
    dontFryRule:
      "Feeding 5V to NRF24L01 VCC destroys the Nordic RF transceiver instantly. Solder a 10µF electrolytic capacitor directly across VCC and GND to prevent TX brownouts.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.28, 0.16, 0.52] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.0, 0.16, 0.52] },
      { id: "spi", label: "SPI BUS", role: "gpio3v3", voltage: "3.3V", localPos: [0.28, 0.16, 0.52] },
    ],
  },
  {
    id: "buzzer",
    name: "Piezo Active/Passive Buzzer",
    shortName: "Buzzer",
    category: "Displays/Comms",
    operatingVoltage: "3.3V–5V DC",
    logicLevel: "Digital / PWM Tone",
    typicalCurrentMa: 25,
    keyPins: ["I/O Signal", "VCC", "GND"],
    dontFryRule:
      "Magnetic buzzers draw inductive current spikes — use a module with an onboard NPN driver transistor or add a 100Ω series resistor to protect 3.3V MCU pins.",
    pins: [
      { id: "vcc", label: "VCC 3.3V", role: "power3v3", voltage: "3.3V", localPos: [-0.22, 0.14, 0.52] },
      { id: "io", label: "PWM I/O", role: "pwm", voltage: "3.3V", localPos: [0.0, 0.14, 0.52] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.22, 0.14, 0.52] },
    ],
  },

  // ==================== POWER / PASSIVES (6) ====================
  {
    id: "breadboard",
    name: "Half Breadboard (400-pt)",
    shortName: "Breadboard",
    category: "Power/Passives",
    operatingVoltage: "0–12V (< 1A max rail)",
    logicLevel: "Passive bus + 1k/2k divider",
    typicalCurrentMa: 0,
    keyPins: ["+5V Bus", "GND Star Bus", "DIV 5V IN", "DIV 3.3V OUT"],
    dontFryRule:
      "Solderless breadboard clips are rated under 1A. Never route high-current motor or multi-servo power rails through a breadboard — use screw terminals.",
    pins: [
      { id: "bus5v", label: "+5V Rail", role: "power5v", voltage: "5V", localPos: [-0.62, 0.26, 0.85] },
      { id: "busgnd", label: "GND Bus", role: "gnd", voltage: "0V", localPos: [-0.62, 0.26, -0.85] },
      { id: "divin", label: "DIV 5V IN", role: "gpio5v", voltage: "5V", localPos: [0.22, 0.26, 0.35] },
      { id: "divout", label: "DIV 3.3V", role: "gpio3v3", voltage: "3.3V", localPos: [0.22, 0.26, -0.35] },
    ],
  },
  {
    id: "lipo",
    name: "2S 7.4V LiPo Battery",
    shortName: "2S LiPo",
    category: "Power/Passives",
    operatingVoltage: "7.4V nom (8.4V full)",
    logicLevel: "High-current DC Source",
    typicalCurrentMa: 0,
    keyPins: ["VBAT+ (Red 7.4V)", "GND- (Black 0V)", "XT60"],
    dontFryRule:
      "Never short Red & Black leads (20A+ thermal runaway hazard) and never feed 7.4V directly into 5V or 3.3V pins — always regulate via buck converter or L298N +12V.",
    pins: [
      { id: "vbat", label: "VBAT+ 7.4V", role: "powerVbat", voltage: "7.4V", localPos: [0.85, 0.2, 0.18] },
      { id: "gnd", label: "GND-", role: "gnd", voltage: "0V", localPos: [0.85, 0.2, -0.18] },
    ],
  },
  {
    id: "buck_5v",
    name: "LM2596 5V 3A Buck Converter",
    shortName: "5V Buck",
    category: "Power/Passives",
    operatingVoltage: "7–35V IN → 5.0V OUT",
    logicLevel: "Switched DC Regulator (3A)",
    typicalCurrentMa: 10,
    keyPins: ["IN+ (VBAT)", "IN- (GND)", "OUT+ (5.0V)", "OUT- (GND)"],
    dontFryRule:
      "ALWAYS measure and trim the brass potentiometer with a multimeter to 5.00V BEFORE connecting your MCU or servos — factory units often ship set to full input voltage!",
    pins: [
      { id: "vin", label: "IN+ VBAT", role: "powerVbat", voltage: "7.4V", localPos: [-0.72, 0.16, 0.28] },
      { id: "gnd_in", label: "GND", role: "gnd", voltage: "0V", localPos: [-0.72, 0.16, -0.28] },
      { id: "vout", label: "OUT+ 5V", role: "power5v", voltage: "5V", localPos: [0.72, 0.16, 0.28] },
      { id: "gnd", label: "OUT GND", role: "gnd", voltage: "0V", localPos: [0.72, 0.16, -0.28] },
    ],
  },
  {
    id: "level_shifter",
    name: "4-Ch Logic Level Shifter",
    shortName: "Level Shift",
    category: "Power/Passives",
    operatingVoltage: "HV 5V / LV 3.3V",
    logicLevel: "Bidirectional BSS138",
    typicalCurrentMa: 2,
    keyPins: ["HV (5V)", "LV (3.3V)", "GND", "HV1–HV4", "LV1–LV4"],
    dontFryRule:
      "Both HV (5V) and LV (3.3V) reference rails plus shared GND must be connected for MOSFET shifting to work. Never swap HV and LV.",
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
    name: "10kΩ Rotary Potentiometer",
    shortName: "10kΩ Pot",
    category: "Power/Passives",
    operatingVoltage: "3.3V or 5V Reference",
    logicLevel: "Ratiometric Analog Wiper",
    typicalCurrentMa: 1,
    keyPins: ["VCC (Ref)", "WIPER (ADC)", "GND"],
    dontFryRule:
      "Wire the outer pin to 3.3V (not 5V) when feeding an ESP32/STM32/Pico ADC, otherwise turning the knob past 66% overdrives the ADC above 3.3V.",
    pins: [
      { id: "vcc", label: "VCC", role: "power3v3", voltage: "3.3V", localPos: [-0.24, 0.16, 0.56] },
      { id: "wiper", label: "WIPER", role: "analog", voltage: "3.3V", localPos: [0.0, 0.16, 0.56] },
      { id: "gnd", label: "GND", role: "gnd", voltage: "0V", localPos: [0.24, 0.16, 0.56] },
    ],
  },
  {
    id: "resistor_div",
    name: "1kΩ / 2kΩ Voltage Divider",
    shortName: "1k/2k Div",
    category: "Power/Passives",
    operatingVoltage: "5.0V IN → 3.33V OUT",
    logicLevel: "Passive 2:3 Attenuator",
    typicalCurrentMa: 2,
    keyPins: ["5V IN (Top R1)", "3.3V OUT (Mid)", "GND (Bottom R2)"],
    dontFryRule:
      "Place R1 (1kΩ) in series with the 5V signal and R2 (2kΩ) from the midpoint to GND. Swapping R1 and R2 produces 1.67V, which fails to register as logic HIGH.",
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
]);

/**
 * 100% Client-Side Deterministic Magic-Smoke Catcher (0 API Calls).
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
      title: "Direct Power-to-GND Short Circuit",
      fix: "Disconnect immediately! Shorting VCC/VBAT to GND burns PCB traces or triggers LiPo thermal runaway.",
    };
  }

  // 2. 7.4V+ Battery connected directly to non-VBAT rail/GPIO
  if (
    (fromPin.role === "powerVbat" && toPin.role !== "powerVbat") ||
    (toPin.role === "powerVbat" && fromPin.role !== "powerVbat")
  ) {
    return {
      severity: "critical",
      title: "High-Voltage Battery Directly Into 5V/Logic Pin",
      fix: "Route 2S LiPo VBAT+ strictly into L298N +12V VM, A4988 VMOT, or LM2596 5V Buck IN+ — never into MCU or sensor pins.",
    };
  }

  // 3. 5V Signal or 5V Rail driven directly into 3.3V MCU / 3.3V-only module (BMP280, NRF24, ESP32, STM32, Pico, ESP8266)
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
    fromComp === "bmp280" ||
    toComp === "bmp280" ||
    fromComp === "nrf24" ||
    toComp === "nrf24" ||
    fromComp === "hc05" ||
    toComp === "hc05";

  if (
    (roles.includes("gpio5vOut") && has3v3Target && targets3v3Device) ||
    (has5vOut && has3v3Target)
  ) {
    return {
      severity: "critical",
      title: "5V Signal / Rail Driven Into 3.3V Pin",
      fix: "Insert a 1kΩ / 2kΩ voltage divider (5.0V × 2k / 3k = 3.33V) or 4-Ch Logic Level Shifter before connecting to a 3.3V pin.",
    };
  }

  // 4. Direct TT Motor driven by MCU GPIO
  if (
    (fromComp === "tt_motor" && ALL_MCUS.has(toComp) && toPin.role !== "gnd") ||
    (toComp === "tt_motor" && ALL_MCUS.has(fromComp) && fromPin.role !== "gnd")
  ) {
    return {
      severity: "critical",
      title: "DC Motor Driven Directly From MCU Pin",
      fix: "MCU GPIOs max out at 20–40mA and lack flyback protection. Route the TT motor through an L298N H-bridge instead.",
    };
  }

  // 5. ESP32 Strapping Pin Trap
  if (roles.includes("strap")) {
    return {
      severity: "warning",
      title: "ESP32 Boot-Strap Pin Conflict (GPIO12)",
      fix: "Driving GPIO12 HIGH at boot switches internal flash to 1.8V and prevents startup. Move to GPIO18, GPIO5, or GPIO25.",
    };
  }

  // 6. High-current Actuator powered directly from MCU 5V/3.3V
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
      title: "High-Current Actuator Powered From MCU Rail",
      fix: "Stall spikes (>650mA) brown-out the MCU or blow the USB polyfuse. Power actuators from an external LM2596 5V buck rail with shared GND.",
    };
  }

  return null;
}

export function pickWireColor(roleA: PinRole, roleB: PinRole): string {
  if (roleA === "gnd" || roleB === "gnd") return "#3F4652";
  if (roleA === "powerVbat" || roleB === "powerVbat") return "#EF4444";
  if (roleA === "power5v" || roleB === "power5v") return "#D98A4E";
  if (roleA === "power3v3" || roleB === "power3v3") return "#00D4FF";
  if (roleA === "i2c" || roleB === "i2c") return "#38BDF8";
  if (roleA === "pwm" || roleB === "pwm") return "#F59E0B";
  if (roleA === "gpio5vOut" || roleB === "gpio5vOut") return "#EF4444";
  return "#94A3B8";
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
   LOCALSTORAGE CACHE + BYOK KEY HELPERS (0 API CALLS ON RELOAD)
   ============================================================================ */

const CACHE_STORAGE_KEY = "pinwise_architect_cache_v2";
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
      "Estimated lab kit total",
    ]
      .map(esc)
      .join(",")
  );
  const slug = bp.project_title.toLowerCase().replace(/[^a-z0-9]+/g, "_");
  triggerBlobDownload(
    [header.join(","), ...rows].join("\n"),
    `${slug}_bom.csv`,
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
      ctx.fillStyle = "#07080A";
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
