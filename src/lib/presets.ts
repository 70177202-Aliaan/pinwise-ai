import type { DemoPreset, FaultPreset } from "./types";

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "esp32-rover",
    label: "ESP32 Obstacle-Avoiding Robot (L298N + HC-SR04 + 2S LiPo)",
    shortTag: "ESP32 Rover",
    mcu: "ESP32",
    description:
      "ESP32 DevKit two-wheel obstacle-avoiding robot powered by a 2S 7.4V LiPo battery pack. Uses an L298N dual H-bridge motor driver for two TT DC gear motors and a 5V HC-SR04 ultrasonic sensor for forward obstacle detection, with UART debug logging at 115200 baud.",
    sampleBlueprint: {
      is_valid_hardware_request: true,
      project_title: "ESP32 Obstacle-Avoiding Robot",
      recommended_mcu: "ESP32",
      target_mcu: "ESP32",
      budget_tier: "Student Low-Cost",
      summary:
        "Dual-motor 2S LiPo differential rover pairing ESP32-S3, L298N H-bridge PWM drive, and HC-SR04 ultrasonic rangefinder with a 1kΩ/2kΩ resistive divider on ECHO and star common ground.",
      base_risk_score: 76,
      component_models: ["esp32", "l298n", "hcsr04", "breadboard", "lipo"],
      hazards: [
        {
          id: "haz-esp-echo-5v",
          title: "5V HC-SR04 ECHO into 3.3V ESP32 GPIO",
          severity: "critical",
          category: "Logic Level Mismatch",
          description:
            "ESP32 GPIOs are NOT 5V-tolerant. Driving ECHO (5V TTL) straight into GPIO18 forward-biases the ESD clamp diode and permanently damages the pin or SoC.",
          fix: "Insert a voltage divider on ECHO via the breadboard: 1kΩ series resistor from ECHO to GPIO18, and 2kΩ pull-down from GPIO18 to GND (outputs 3.33V).",
          affectedPins: "HC-SR04 ECHO → GPIO18",
          riskPoints: 34,
        },
        {
          id: "haz-esp-common-gnd",
          title: "Missing Common Ground Between 2S LiPo / L298N and ESP32",
          severity: "critical",
          category: "Ground Reference",
          description:
            "Powering ESP32 from USB while L298N runs on 2S LiPo without a shared ground leaves PWM/IN lines floating and causes uncontrolled full-speed wheel surges.",
          fix: "Run a dedicated black 22AWG ground jumper tying L298N GND, ESP32 GND, breadboard GND bus, and HC-SR04 GND together.",
          affectedPins: "L298N GND ↔ ESP32 GND ↔ HC-SR04 GND",
          riskPoints: 26,
        },
        {
          id: "haz-esp-boot-strap",
          title: "ESP32 Strapping Pin Trap (Avoid GPIO0, GPIO2, GPIO12, GPIO15)",
          severity: "warning",
          category: "Boot-Pin Conflict",
          description:
            "Wiring motor inputs to GPIO12 (MTDI) can latch flash voltage to 1.8V and block boot.",
          fix: "Assign safe push-pull GPIOs (25, 26, 27, 14, 18, 19) for L298N and GPIO5 for TRIG.",
          affectedPins: "GPIO25–27, GPIO14, GPIO18, GPIO5",
          riskPoints: 10,
        },
        {
          id: "haz-esp-brownout",
          title: "L298N Onboard 78M05 Brownout Under Motor Stall",
          severity: "warning",
          category: "Power Integrity",
          description:
            "Motor reversal surges pull >1.5A from the 2S LiPo and can sag the 5V rail below 4.3V, triggering ESP32 BROWNOUT_RST.",
          fix: "Place a 470µF 16V capacitor across L298N +12V/GND and a 100µF cap across ESP32 VIN/GND.",
          affectedPins: "L298N +5V → ESP32 VIN",
          riskPoints: 6,
        },
      ],
      pinout_matrix: [
        { componentPin: "2S LiPo VBAT+ (7.4V)", mcuPin: "L298N +12V VM", wireColor: "Red", voltage: "7.4V", signalType: "PWR", safetyNote: "Add inline SPST kill switch" },
        { componentPin: "L298N +5V Out", mcuPin: "ESP32 VIN (5V)", wireColor: "Orange", voltage: "5.0V", signalType: "PWR", safetyNote: "Disconnect when flashing over USB" },
        { componentPin: "L298N GND", mcuPin: "ESP32 GND (Star Bus)", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Mandatory common ground" },
        { componentPin: "L298N ENA", mcuPin: "GPIO25", wireColor: "Yellow", voltage: "3.3V", signalType: "PWM", safetyNote: "Remove ENA 2-pin jumper cap" },
        { componentPin: "L298N IN1 / IN2", mcuPin: "GPIO26 / GPIO27", wireColor: "Blue", voltage: "3.3V", signalType: "GPIO", safetyNote: "L298N VIH = 2.3V (3.3V safe)" },
        { componentPin: "HC-SR04 VCC", mcuPin: "Breadboard +5V", wireColor: "Red", voltage: "5.0V", signalType: "PWR", safetyNote: "HC-SR04 requires 5V supply" },
        { componentPin: "HC-SR04 TRIG", mcuPin: "GPIO5", wireColor: "Cyan", voltage: "3.3V", signalType: "GPIO", safetyNote: "10µs trigger pulse" },
        { componentPin: "HC-SR04 ECHO", mcuPin: "GPIO18 (via 1k/2k)", wireColor: "Coral", voltage: "3.33V*", signalType: "GPIO", safetyNote: "CRITICAL: 1kΩ series + 2kΩ to GND" },
      ],
      wiring_svg_connections: [
        { id: "w-esp-1", fromComponent: "lipo", fromPin: "vbat", toComponent: "l298n", toPin: "vm", wireColor: "Red", signalType: "PWR", voltage: "7.4V", note: "2S LiPo +7.4V to L298N VM terminal (through switch)", stepOrder: 1 },
        { id: "w-esp-2", fromComponent: "lipo", fromPin: "gnd", toComponent: "l298n", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "2S LiPo negative to L298N GND terminal", stepOrder: 2 },
        { id: "w-esp-3", fromComponent: "l298n", fromPin: "gnd", toComponent: "esp32", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Mandatory common star ground between L298N and ESP32", stepOrder: 3 },
        { id: "w-esp-4", fromComponent: "l298n", fromPin: "v5", toComponent: "esp32", toPin: "vin", wireColor: "Orange", signalType: "PWR", voltage: "5.0V", note: "Regulated 5V from L298N 78M05 to ESP32 VIN", stepOrder: 4 },
        { id: "w-esp-5", fromComponent: "l298n", fromPin: "ena", toComponent: "esp32", toPin: "gpio25", wireColor: "Yellow", signalType: "PWM", voltage: "3.3V", note: "PWM speed control on safe GPIO25", stepOrder: 5 },
        { id: "w-esp-6", fromComponent: "esp32", fromPin: "gpio5", toComponent: "hcsr04", toPin: "trig", wireColor: "Cyan", signalType: "GPIO", voltage: "3.3V", note: "10µs ultrasonic trigger pulse on GPIO5", stepOrder: 6 },
        { id: "w-esp-7", fromComponent: "hcsr04", fromPin: "echo", toComponent: "breadboard", toPin: "divin", wireColor: "Red", signalType: "GPIO", voltage: "5.0V", note: "Route 5V ECHO into breadboard 1kΩ / 2kΩ divider first", stepOrder: 7 },
        { id: "w-esp-8", fromComponent: "breadboard", fromPin: "divout", toComponent: "esp32", toPin: "gpio18", wireColor: "Green", signalType: "GPIO", voltage: "3.33V", note: "Clamped 3.33V divider output safely enters ESP32 GPIO18", stepOrder: 8 },
      ],
      mermaid_diagram: `flowchart LR
  BAT["2S LiPo 7.4V"] --> L298["L298N Motor Driver"]
  BAT --> GND(("Star GND Bus"))
  L298 -->|"+5V Reg"| ESP["ESP32-S3 DevKit"]
  L298 -->|"+5V"| US["HC-SR04 Ultrasonic"]
  L298 --> GND
  ESP --> GND
  US --> GND
  ESP -->|"GPIO25-27 PWM/DIR"| L298
  ESP -->|"GPIO5 TRIG 3.3V"| US
  US -->|"ECHO 5V"| DIV["1k / 2k Divider (3.33V)"]
  DIV -->|"GPIO18"| ESP
  DIV --> GND`,
      bom: [
        { part: "ESP32-S3 DevKit", quantity: "1", spec: "3.3V WiFi/BLE MCU", category: "core", purpose: "Main rover controller", estimated_cost_pkr: 1850, estimated_cost_usd: 6.6, current_ma: 120 },
        { part: "L298N Dual H-Bridge", quantity: "1", spec: "2A/ch, 78M05 reg", category: "power", purpose: "DC gear motor driver", estimated_cost_pkr: 550, estimated_cost_usd: 2.0, current_ma: 85 },
        { part: "2x TT Gear Motors", quantity: "2", spec: "6V, 310mA load", category: "core", purpose: "Differential drive wheels", estimated_cost_pkr: 700, estimated_cost_usd: 2.5, current_ma: 620 },
        { part: "HC-SR04 Ultrasonic", quantity: "1", spec: "5V, 2–400cm", category: "core", purpose: "Obstacle distance sensor", estimated_cost_pkr: 320, estimated_cost_usd: 1.15, current_ma: 15 },
        { part: "2S 7.4V 1500mAh LiPo", quantity: "1", spec: "25C w/ XT60", category: "power", purpose: "Mobile power source", estimated_cost_pkr: 2400, estimated_cost_usd: 8.6, current_ma: 0 },
        { part: "1kΩ + 2kΩ Resistors & 470µF Cap", quantity: "1 pack", spec: "1/4W 1% + 16V cap", category: "passive", purpose: "ECHO 3.3V divider + brownout filter", estimated_cost_pkr: 150, estimated_cost_usd: 0.55, current_ma: 2 },
        { part: "Half Breadboard + Dupont Jumpers", quantity: "1 kit", spec: "400-pt + M-F/M-M", category: "wiring", purpose: "Divider & signal wiring", estimated_cost_pkr: 450, estimated_cost_usd: 1.6, current_ma: 0 },
      ],
      power_budget: {
        total_ma_idle: 222,
        total_ma_peak: 842,
        usb_safe: false,
        recommended_battery: "2S 7.4V 1500mAh LiPo (XT60)",
        estimated_runtime_hours: 2.4,
      },
      firmware_filename: "esp32_obstacle_rover.ino",
      starter_code: `#include <Arduino.h>

constexpr int PIN_ENA = 25, PIN_IN1 = 26, PIN_IN2 = 27;
constexpr int PIN_TRIG = 5, PIN_ECHO = 18; // ECHO MUST pass through 1k/2k divider

long readDistanceCm() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  unsigned long dur = pulseIn(PIN_ECHO, HIGH, 25000UL);
  return dur == 0 ? -1 : static_cast<long>(dur * 0.0343 / 2.0);
}

void setDrive(int speed) {
  digitalWrite(PIN_IN1, speed >= 0);
  digitalWrite(PIN_IN2, speed < 0);
  analogWrite(PIN_ENA, constrain(abs(speed), 0, 255));
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_ENA, OUTPUT);
  pinMode(PIN_IN1, OUTPUT);
  pinMode(PIN_IN2, OUTPUT);
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  setDrive(0);
  Serial.println("[PINWISE] ESP32 Rover Ready — Motors Stopped");
}

void loop() {
  long cm = readDistanceCm();
  if (cm < 0) {
    Serial.println("[WARN] HC-SR04 timeout — check 1k/2k divider & GND");
    setDrive(0);
  } else if (cm < 22) {
    Serial.printf("[TELEM] dist=%ldcm -> AVOID\\n", cm);
    setDrive(-150);
  } else {
    Serial.printf("[TELEM] dist=%ldcm -> CRUISE\\n", cm);
    setDrive(165);
  }
  delay(120);
}`,
      starter_firmware: {
        language: "cpp",
        framework: "Arduino (ESP32 Core 3.x)",
        filename: "esp32_obstacle_rover.ino",
        code: `#include <Arduino.h>

constexpr int PIN_ENA = 25, PIN_IN1 = 26, PIN_IN2 = 27;
constexpr int PIN_TRIG = 5, PIN_ECHO = 18; // ECHO MUST pass through 1k/2k divider

long readDistanceCm() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  unsigned long dur = pulseIn(PIN_ECHO, HIGH, 25000UL);
  return dur == 0 ? -1 : static_cast<long>(dur * 0.0343 / 2.0);
}

void setDrive(int speed) {
  digitalWrite(PIN_IN1, speed >= 0);
  digitalWrite(PIN_IN2, speed < 0);
  analogWrite(PIN_ENA, constrain(abs(speed), 0, 255));
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_ENA, OUTPUT);
  pinMode(PIN_IN1, OUTPUT);
  pinMode(PIN_IN2, OUTPUT);
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  setDrive(0);
  Serial.println("[PINWISE] ESP32 Rover Ready — Motors Stopped");
}

void loop() {
  long cm = readDistanceCm();
  if (cm < 0) {
    Serial.println("[WARN] HC-SR04 timeout — check 1k/2k divider & GND");
    setDrive(0);
  } else if (cm < 22) {
    Serial.printf("[TELEM] dist=%ldcm -> AVOID\\n", cm);
    setDrive(-150);
  } else {
    Serial.printf("[TELEM] dist=%ldcm -> CRUISE\\n", cm);
    setDrive(165);
  }
  delay(120);
}`,
      },
      bringup_checklist: [
        { id: "step-esp-1", order: 1, title: "Continuity Check: No 5V/GND or 3.3V/GND Short", instruction: "With LiPo and USB unplugged, verify open circuit across +5V/GND and 3V3/GND.", expectedResult: "No continuity beep (>1kΩ).", powerState: "POWER_OFF" },
        { id: "step-esp-2", order: 2, title: "Verify 1kΩ / 2kΩ ECHO Divider", instruction: "Confirm 1kΩ is in series with ECHO and 2kΩ pulls the GPIO18 node to GND.", expectedResult: "Divider yields 3.33V from 5.0V ECHO.", powerState: "POWER_OFF" },
        { id: "step-esp-3", order: 3, title: "Verify Common Star Ground & ENA Cap Removed", instruction: "Measure 0Ω across L298N GND, ESP32 GND, and HC-SR04 GND.", expectedResult: "< 0.4Ω across all ground points.", powerState: "POWER_OFF" },
        { id: "step-esp-4", order: 4, title: "USB-Only Boot & Ultrasonic Telemetry Check", instruction: "Flash firmware with LiPo OFF and read distance over 115200 baud UART.", expectedResult: "Clean distance readings in cm with zero resets.", powerState: "USB_ONLY" },
      ],
      viva_questions: [
        {
          id: "viva-esp-1",
          question: "Why must the HC-SR04 ECHO pin pass through a 1kΩ / 2kΩ voltage divider before reaching ESP32 GPIO18?",
          options: [
            "To boost the ultrasonic sound amplitude",
            "Because ECHO outputs 5.0V while ESP32 GPIOs are strictly 3.3V max",
            "To double the UART baud rate to 115200",
            "To prevent the LiPo battery from discharging",
          ],
          correctIndex: 1,
          explanation: "ESP32 GPIOs are not 5V tolerant. A 1kΩ series + 2kΩ pull-down divider scales 5.0V to 3.33V safely.",
        },
        {
          id: "viva-esp-2",
          question: "What happens if the L298N GND and ESP32 GND are NOT connected together?",
          options: [
            "The motors spin twice as efficiently",
            "PWM and direction signals lack a return reference and behave erratically",
            "The HC-SR04 switches to I2C mode automatically",
            "Nothing — USB ground wirelessly couples to the LiPo",
          ],
          correctIndex: 1,
          explanation: "Every voltage signal is measured relative to GND; without a common ground, logic highs/lows float unpredictably.",
        },
        {
          id: "viva-esp-3",
          question: "Why should a 470µF electrolytic capacitor be placed across the L298N power input?",
          options: [
            "To absorb motor inrush current spikes and prevent ESP32 brownout resets",
            "To convert DC battery power into AC for the motors",
            "To step 7.4V up to 12V",
            "To replace the 1kΩ resistor on ECHO",
          ],
          correctIndex: 0,
          explanation: "DC motor stall/reversal surges transiently droop the battery rail; bulk capacitance holds the rail up past ESP32's brownout threshold.",
        },
      ],
    },
  },
  {
    id: "stm32-telemetry",
    label: 'STM32 Smart Sensor Telemetry Node (BMP280 + 0.96" OLED + UART)',
    shortTag: "STM32 Telemetry",
    mcu: "STM32",
    description:
      'STM32F411RE Nucleo-64 environmental telemetry node reading a BMP280 I2C barometric sensor and displaying live readouts on a 0.96" SSD1306 I2C OLED (0x3C), streaming CSV packets over USART2 at 115200 baud.',
    sampleBlueprint: {
      is_valid_hardware_request: true,
      project_title: "STM32 Smart Sensor Telemetry Node",
      recommended_mcu: "STM32",
      target_mcu: "STM32",
      budget_tier: "Standard Lab",
      summary:
        "3.3V shared-I2C1 telemetry node on STM32F411RE combining BMP280 (0x76) and SSD1306 OLED (0x3C) with 4.7kΩ pull-ups and ST-LINK USART2 streaming.",
      base_risk_score: 52,
      component_models: ["stm32", "oled", "soil_dht", "breadboard"],
      hazards: [
        {
          id: "haz-stm-3v3",
          title: "Bare BMP280 Rated 3.6V Max — Never Connect to 5V",
          severity: "critical",
          category: "Overvoltage",
          description: "Most GY-BMP280-3.3 modules omit an LDO. Wiring VCC to Nucleo 5V destroys the MEMS die instantly.",
          fix: "Feed both the BMP280 and OLED strictly from Nucleo CN6 3V3.",
          affectedPins: "BMP280 VCC → CN6 3V3",
          riskPoints: 28,
        },
        {
          id: "haz-stm-oled-pin",
          title: "SSD1306 OLED Pin Order Varies by Vendor",
          severity: "warning",
          category: "Reverse Polarity",
          description: "Some OLED modules use GND-VCC-SCL-SDA while others swap pins 1 and 2.",
          fix: "Inspect the front silkscreen before powering on.",
          affectedPins: "OLED VCC / GND",
          riskPoints: 14,
        },
        {
          id: "haz-stm-pullup",
          title: "Missing 4.7kΩ I2C1 Pull-Up Resistors",
          severity: "warning",
          category: "Bus Integrity",
          description: "Open-drain I2C lines distort at 400kHz without proper pull-ups, triggering HAL_I2C_ERROR_AF (NACK).",
          fix: "Connect 4.7kΩ resistors from PB8 (SCL) and PB9 (SDA) to 3.3V.",
          affectedPins: "PB8 (SCL), PB9 (SDA)",
          riskPoints: 10,
        },
      ],
      pinout_matrix: [
        { componentPin: "OLED & Sensor VCC", mcuPin: "CN6 3V3", wireColor: "Red", voltage: "3.3V", signalType: "PWR", safetyNote: "3.3V rail only" },
        { componentPin: "OLED & Sensor GND", mcuPin: "CN6 GND", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Shared bus ground" },
        { componentPin: "Shared I2C SCL", mcuPin: "PB8 (I2C1_SCL)", wireColor: "Yellow", voltage: "3.3V", signalType: "I2C", safetyNote: "4.7kΩ pull-up to 3.3V" },
        { componentPin: "Shared I2C SDA", mcuPin: "PB9 (I2C1_SDA)", wireColor: "Blue", voltage: "3.3V", signalType: "I2C", safetyNote: "4.7kΩ pull-up to 3.3V" },
        { componentPin: "ST-LINK VCP", mcuPin: "PA2 / PA3 (USART2)", wireColor: "Onboard", voltage: "3.3V", signalType: "UART", safetyNote: "Reserved for USB telemetry" },
      ],
      wiring_svg_connections: [
        { id: "w-stm-1", fromComponent: "stm32", fromPin: "3v3", toComponent: "oled", toPin: "vcc", wireColor: "Red", signalType: "PWR", voltage: "3.3V", note: "3.3V regulated supply to OLED VCC", stepOrder: 1 },
        { id: "w-stm-2", fromComponent: "stm32", fromPin: "gnd", toComponent: "oled", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Common ground to OLED GND", stepOrder: 2 },
        { id: "w-stm-3", fromComponent: "stm32", fromPin: "pb8", toComponent: "oled", toPin: "scl", wireColor: "Yellow", signalType: "I2C", voltage: "3.3V", note: "I2C1 SCL clock line (4.7kΩ pull-up)", stepOrder: 3 },
        { id: "w-stm-4", fromComponent: "stm32", fromPin: "pb9", toComponent: "oled", toPin: "sda", wireColor: "Blue", signalType: "I2C", voltage: "3.3V", note: "I2C1 SDA data line (4.7kΩ pull-up)", stepOrder: 4 },
        { id: "w-stm-5", fromComponent: "stm32", fromPin: "3v3", toComponent: "soil_dht", toPin: "vcc", wireColor: "Red", signalType: "PWR", voltage: "3.3V", note: "3.3V strictly to barometric/env sensor", stepOrder: 5 },
      ],
      mermaid_diagram: `flowchart LR
  USB["USB ST-LINK"] --> MCU["STM32F411RE Nucleo"]
  MCU -->|"3.3V"| BMP["BMP280 (0x76)"]
  MCU -->|"3.3V"| OLED["SSD1306 OLED (0x3C)"]
  MCU ---|"PB8 SCL (4.7k)"| BMP
  MCU ---|"PB9 SDA (4.7k)"| BMP
  MCU ---|"PB8/PB9 I2C1"| OLED`,
      bom: [
        { part: "STM32 NUCLEO-F411RE", quantity: "1", spec: "Cortex-M4 100MHz", category: "core", purpose: "Main telemetry MCU", estimated_cost_pkr: 4600, estimated_cost_usd: 16.5, current_ma: 85 },
        { part: "BMP280 Sensor Breakout", quantity: "1", spec: "3.3V I2C 0x76", category: "core", purpose: "Pressure & temperature", estimated_cost_pkr: 420, estimated_cost_usd: 1.5, current_ma: 4 },
        { part: '0.96" SSD1306 OLED', quantity: "1", spec: "128x64 I2C 0x3C", category: "core", purpose: "Live telemetry display", estimated_cost_pkr: 780, estimated_cost_usd: 2.8, current_ma: 28 },
        { part: "4.7kΩ Pull-ups + 100nF Caps", quantity: "2 each", spec: "1/4W + X7R", category: "passive", purpose: "Crisp I2C rise times", estimated_cost_pkr: 100, estimated_cost_usd: 0.35, current_ma: 2 },
        { part: "Half Breadboard + Jumpers", quantity: "1 set", spec: "400-pt", category: "wiring", purpose: "Shared I2C bus", estimated_cost_pkr: 420, estimated_cost_usd: 1.5, current_ma: 0 },
      ],
      power_budget: {
        total_ma_idle: 95,
        total_ma_peak: 119,
        usb_safe: true,
        recommended_battery: "USB 5V or 1S 3.7V 1000mAh LiPo w/ boost",
        estimated_runtime_hours: 8.4,
      },
      firmware_filename: "stm32_i2c_telemetry.c",
      starter_code: `#include "main.h"
#include <stdio.h>
#include <string.h>

extern I2C_HandleTypeDef hi2c1;
extern UART_HandleTypeDef huart2;

static void log_uart(const char *s) {
  HAL_UART_Transmit(&huart2, (uint8_t *)s, (uint16_t)strlen(s), 100);
}

void PinWise_I2C_Scan(void) {
  char line[64];
  log_uart("[PINWISE] Scanning I2C1 (PB8/PB9)...\\r\\n");
  for (uint8_t a = 0x08; a < 0x78; a++) {
    if (HAL_I2C_IsDeviceReady(&hi2c1, (uint16_t)(a << 1), 2, 10) == HAL_OK) {
      snprintf(line, sizeof(line), "[OK] ACK at 0x%02X\\r\\n", a);
      log_uart(line);
    }
  }
}`,
      starter_firmware: {
        language: "c",
        framework: "STM32Cube HAL",
        filename: "stm32_i2c_telemetry.c",
        code: `#include "main.h"
#include <stdio.h>
#include <string.h>

extern I2C_HandleTypeDef hi2c1;
extern UART_HandleTypeDef huart2;

static void log_uart(const char *s) {
  HAL_UART_Transmit(&huart2, (uint8_t *)s, (uint16_t)strlen(s), 100);
}

void PinWise_I2C_Scan(void) {
  char line[64];
  log_uart("[PINWISE] Scanning I2C1 (PB8/PB9)...\\r\\n");
  for (uint8_t a = 0x08; a < 0x78; a++) {
    if (HAL_I2C_IsDeviceReady(&hi2c1, (uint16_t)(a << 1), 2, 10) == HAL_OK) {
      snprintf(line, sizeof(line), "[OK] ACK at 0x%02X\\r\\n", a);
      log_uart(line);
    }
  }
}`,
      },
      bringup_checklist: [
        { id: "step-stm-1", order: 1, title: "Verify OLED Silkscreen Pin Order", instruction: "Confirm VCC and GND pins match your OLED header silkscreen.", expectedResult: "Red on VCC, black on GND.", powerState: "POWER_OFF" },
        { id: "step-stm-2", order: 2, title: "Confirm Strictly 3.3V Supply", instruction: "Check zero jumpers occupy Nucleo 5V or VIN headers.", expectedResult: "Both devices powered from CN6 3V3.", powerState: "POWER_OFF" },
        { id: "step-stm-3", order: 3, title: "Run I2C1 Bus Scan Over USART2", instruction: "Open Web Serial at 115200 baud and inspect scan ACKs.", expectedResult: "ACK printed at 0x3C (OLED) and 0x76 (BMP280).", powerState: "USB_ONLY" },
        { id: "step-stm-4", order: 4, title: "Verify Continuous CSV Telemetry", instruction: "Confirm stable pressure & temperature packets with zero NACK errors.", expectedResult: "1Hz CSV stream active.", powerState: "USB_ONLY" },
      ],
      viva_questions: [
        {
          id: "viva-stm-1",
          question: "Why does I2C require external pull-up resistors (e.g., 4.7kΩ) to 3.3V?",
          options: [
            "I2C uses open-drain outputs that can only pull LOW, never actively drive HIGH",
            "To double the bus voltage to 6.6V",
            "To protect USB power from short circuits",
            "Because STM32 lacks a clock generator",
          ],
          correctIndex: 0,
          explanation: "Open-drain SDA/SCL drivers sink current to pull LOW; pull-up resistors restore the bus cleanly to 3.3V HIGH.",
        },
        {
          id: "viva-stm-2",
          question: "What causes HAL_I2C_ERROR_AF (NACK) at address 0x3C on an SSD1306 OLED?",
          options: [
            "Swapped SDA/SCL, wrong I2C address (0x3D), or missing pull-ups/power",
            "Baud rate set to 115200 instead of 9600",
            "Missing motor driver heatsink",
            "Using 3.3V instead of 12V",
          ],
          correctIndex: 0,
          explanation: "NACK means no slave acknowledged the address byte — typically swapped SDA/SCL, loose VCC/GND, or alternate 0x3D strap.",
        },
        {
          id: "viva-stm-3",
          question: "Why must a bare GY-BMP280-3.3 breakout never be wired to Nucleo 5V?",
          options: [
            "Its maximum supply rating is 3.6V and it has no onboard 5V-to-3.3V regulator",
            "5V lowers its barometric resolution",
            "Nucleo 5V only outputs AC power",
            "BMP280 only works on SPI at 5V",
          ],
          correctIndex: 0,
          explanation: "Exceeding the 3.6V absolute maximum rating permanently damages the BMP280 MEMS sensor.",
        },
      ],
    },
  },
  {
    id: "plant-watering",
    label: "Automatic Plant Watering System (ESP32 + Soil Sensor + 5V Relay + Pump)",
    shortTag: "Plant Watering",
    mcu: "ESP32",
    description:
      "ESP32 automatic plant watering controller using a capacitive soil moisture sensor on GPIO34 ADC, driving a 5V opto-isolated relay module on GPIO18 to switch a 5V mini submersible water pump powered by an external 5V supply with a flyback diode.",
    sampleBlueprint: {
      is_valid_hardware_request: true,
      project_title: "Automatic Plant Watering System",
      recommended_mcu: "ESP32",
      target_mcu: "ESP32",
      budget_tier: "Student Low-Cost",
      summary:
        "Closed-loop ESP32 irrigation controller sampling capacitive soil moisture at 3.3V ADC and toggling an opto-isolated 5V relay + flyback-protected mini pump.",
      base_risk_score: 68,
      component_models: ["esp32", "soil_dht", "relay", "breadboard", "lipo"],
      hazards: [
        {
          id: "haz-plant-flyback",
          title: "Missing 1N4007 Flyback Diode Across DC Water Pump",
          severity: "critical",
          category: "Inductive Kickback",
          description:
            "When the relay opens, the pump motor coil generates a >40V reverse inductive spike that arcs relay contacts and crashes or resets the ESP32.",
          fix: "Solder a 1N4007 diode reverse-biased across the pump terminals (silver cathode band to pump +).",
          affectedPins: "Pump + / Pump -",
          riskPoints: 30,
        },
        {
          id: "haz-plant-adc-5v",
          title: "Soil Sensor Powered at 5V Can Overdrive ESP32 ADC",
          severity: "critical",
          category: "Logic Level Mismatch",
          description: "Dry soil drives AOUT near VCC. If VCC is 5V, AOUT exceeds ESP32's 3.3V ADC maximum.",
          fix: "Power the soil moisture sensor strictly from ESP32 3V3 so AOUT stays within 0–3.3V.",
          affectedPins: "Soil VCC → 3V3, AOUT → GPIO34",
          riskPoints: 24,
        },
        {
          id: "haz-plant-pump-rail",
          title: "Do Not Power Mini Pump From ESP32 USB 5V",
          severity: "warning",
          category: "Power Integrity",
          description: "Submersible pumps draw 350–600mA startup surge, browning out the ESP32 if sharing the USB port.",
          fix: "Feed pump power through the relay COM/NO contacts from a dedicated 5V/2A adapter or regulated battery rail.",
          affectedPins: "Relay COM / NO → External 5V",
          riskPoints: 14,
        },
      ],
      pinout_matrix: [
        { componentPin: "Soil Sensor VCC", mcuPin: "ESP32 3V3", wireColor: "Cyan", voltage: "3.3V", signalType: "PWR", safetyNote: "Keeps AOUT <= 3.3V" },
        { componentPin: "Soil Sensor GND", mcuPin: "ESP32 GND", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Shared analog ground" },
        { componentPin: "Soil Sensor AOUT", mcuPin: "GPIO34 (ADC1)", wireColor: "Yellow", voltage: "0–3.3V", signalType: "ANALOG", safetyNote: "ADC1 works with WiFi on" },
        { componentPin: "Relay Module VCC", mcuPin: "External 5V", wireColor: "Red", voltage: "5.0V", signalType: "PWR", safetyNote: "5V relay coil supply" },
        { componentPin: "Relay Module GND", mcuPin: "ESP32 GND", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Common signal return" },
        { componentPin: "Relay Module IN", mcuPin: "GPIO18", wireColor: "Orange", voltage: "3.3V", signalType: "CTRL", safetyNote: "Most modules are active-LOW" },
      ],
      wiring_svg_connections: [
        { id: "w-plt-1", fromComponent: "esp32", fromPin: "3v3", toComponent: "soil_dht", toPin: "vcc", wireColor: "Cyan", signalType: "PWR", voltage: "3.3V", note: "Power soil probe at 3.3V for safe ADC range", stepOrder: 1 },
        { id: "w-plt-2", fromComponent: "esp32", fromPin: "gnd", toComponent: "soil_dht", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Common ground for soil sensor", stepOrder: 2 },
        { id: "w-plt-3", fromComponent: "soil_dht", fromPin: "aout", toComponent: "esp32", toPin: "gpio34", wireColor: "Yellow", signalType: "ANALOG", voltage: "0–3.3V", note: "Analog moisture voltage into ADC1 GPIO34", stepOrder: 3 },
        { id: "w-plt-4", fromComponent: "esp32", fromPin: "gnd", toComponent: "relay", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Share GND with relay driver stage", stepOrder: 4 },
        { id: "w-plt-5", fromComponent: "esp32", fromPin: "gpio18", toComponent: "relay", toPin: "in", wireColor: "Orange", signalType: "CTRL", voltage: "3.3V", note: "Digital pump switch control on GPIO18", stepOrder: 5 },
      ],
      mermaid_diagram: `flowchart LR
  PSU["External 5V 2A"] --> REL["5V Relay Module"]
  PSU -->|"COM / NO"| PUMP["5V Mini Water Pump"]
  PUMP --- DIODE["1N4007 Flyback Diode"]
  ESP["ESP32 DevKit"] -->|"3.3V"| SOIL["Capacitive Soil Sensor"]
  SOIL -->|"AOUT GPIO34"| ESP
  ESP -->|"GPIO18 IN"| REL
  ESP --> GND(("Common GND"))
  REL --> GND
  SOIL --> GND`,
      bom: [
        { part: "ESP32-S3 DevKit", quantity: "1", spec: "3.3V ADC1 + WiFi", category: "core", purpose: "Moisture logic & hysteresis", estimated_cost_pkr: 1850, estimated_cost_usd: 6.6, current_ma: 120 },
        { part: "Capacitive Soil Moisture v1.2", quantity: "1", spec: "3.3V corrosion-free", category: "core", purpose: "Measures soil moisture", estimated_cost_pkr: 350, estimated_cost_usd: 1.25, current_ma: 18 },
        { part: "5V 1-Channel Relay Module", quantity: "1", spec: "Opto-isolated 10A", category: "power", purpose: "Switches pump load", estimated_cost_pkr: 260, estimated_cost_usd: 0.95, current_ma: 75 },
        { part: "5V Mini Submersible Pump + Tube", quantity: "1", spec: "3–6V, 350mA", category: "core", purpose: "Delivers water to pot", estimated_cost_pkr: 480, estimated_cost_usd: 1.7, current_ma: 350 },
        { part: "1N4007 Flyback Diode + 100µF Cap", quantity: "2", spec: "1A 1000V diode", category: "passive", purpose: "Suppresses back-EMF spikes", estimated_cost_pkr: 60, estimated_cost_usd: 0.25, current_ma: 0 },
        { part: "5V 2A Power Adapter + Jumpers", quantity: "1 set", spec: "Barrel jack + wires", category: "wiring", purpose: "Dedicated pump & logic power", estimated_cost_pkr: 650, estimated_cost_usd: 2.35, current_ma: 0 },
      ],
      power_budget: {
        total_ma_idle: 138,
        total_ma_peak: 563,
        usb_safe: false,
        recommended_battery: "5V 2A Wall Adapter or 2S 2000mAh LiPo + 5V Buck",
        estimated_runtime_hours: 9.8,
      },
      firmware_filename: "esp32_plant_watering.ino",
      starter_code: `#include <Arduino.h>

constexpr int PIN_SOIL_ADC = 34;
constexpr int PIN_RELAY = 18;
constexpr int DRY_THRESHOLD = 2450; // Calibrate in dry vs wet soil
constexpr int WET_THRESHOLD = 1900; // Hysteresis prevents relay chatter

bool pumpOn = false;

void setPump(bool enable) {
  pumpOn = enable;
  // Most 5V relay modules are active-LOW: LOW = ON, HIGH = OFF
  digitalWrite(PIN_RELAY, enable ? LOW : HIGH);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_RELAY, OUTPUT);
  setPump(false);
  Serial.println("[PINWISE] Plant Watering Controller Ready — Pump OFF");
}

void loop() {
  int raw = analogRead(PIN_SOIL_ADC);
  if (!pumpOn && raw > DRY_THRESHOLD) {
    setPump(true);
    Serial.printf("[WATER] raw=%d (DRY) -> PUMP ON\\n", raw);
  } else if (pumpOn && raw < WET_THRESHOLD) {
    setPump(false);
    Serial.printf("[WATER] raw=%d (WET) -> PUMP OFF\\n", raw);
  } else {
    Serial.printf("[TELEM] soil_adc=%d pump=%s\\n", raw, pumpOn ? "ON" : "OFF");
  }
  delay(1000);
}`,
      starter_firmware: {
        language: "cpp",
        framework: "Arduino (ESP32)",
        filename: "esp32_plant_watering.ino",
        code: `#include <Arduino.h>

constexpr int PIN_SOIL_ADC = 34;
constexpr int PIN_RELAY = 18;
constexpr int DRY_THRESHOLD = 2450; // Calibrate in dry vs wet soil
constexpr int WET_THRESHOLD = 1900; // Hysteresis prevents relay chatter

bool pumpOn = false;

void setPump(bool enable) {
  pumpOn = enable;
  digitalWrite(PIN_RELAY, enable ? LOW : HIGH);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_RELAY, OUTPUT);
  setPump(false);
  Serial.println("[PINWISE] Plant Watering Controller Ready — Pump OFF");
}

void loop() {
  int raw = analogRead(PIN_SOIL_ADC);
  if (!pumpOn && raw > DRY_THRESHOLD) {
    setPump(true);
    Serial.printf("[WATER] raw=%d (DRY) -> PUMP ON\\n", raw);
  } else if (pumpOn && raw < WET_THRESHOLD) {
    setPump(false);
    Serial.printf("[WATER] raw=%d (WET) -> PUMP OFF\\n", raw);
  } else {
    Serial.printf("[TELEM] soil_adc=%d pump=%s\\n", raw, pumpOn ? "ON" : "OFF");
  }
  delay(1000);
}`,
      },
      bringup_checklist: [
        { id: "step-plt-1", order: 1, title: "Verify 1N4007 Flyback Diode Polarity", instruction: "Ensure silver stripe (cathode) faces pump + terminal so it does not short power.", expectedResult: "Diode blocks forward supply, conducts only inductive kickback.", powerState: "POWER_OFF" },
        { id: "step-plt-2", order: 2, title: "Confirm Soil Sensor on 3.3V Rail", instruction: "Verify soil sensor VCC goes to 3V3 and AOUT to GPIO34.", expectedResult: "Dry air reading stays <= 3.2V.", powerState: "USB_ONLY" },
        { id: "step-plt-3", order: 3, title: "Dry-Test Relay Click Without Water", instruction: "Test GPIO18 relay trigger over serial before submerging pump.", expectedResult: "Crisp relay click and LED toggle with zero ESP32 resets.", powerState: "EXTERNAL_POWER" },
        { id: "step-plt-4", order: 4, title: "Calibrate Dry/Wet Thresholds", instruction: "Dip probe in moist soil and confirm pump stops at WET_THRESHOLD.", expectedResult: "Clean hysteresis without rapid relay chattering.", powerState: "EXTERNAL_POWER" },
      ],
      viva_questions: [
        {
          id: "viva-plt-1",
          question: "Why is a 1N4007 flyback diode connected reverse-biased across the DC water pump?",
          options: [
            "To safely clamp the high-voltage inductive kickback spike when the relay switches OFF",
            "To make the pump spin in reverse",
            "To step 5V down to 3.3V for the soil sensor",
            "To boost pump water pressure",
          ],
          correctIndex: 0,
          explanation: "An inductive motor coil resists sudden current drop (V = L·di/dt), creating a voltage spike that the flyback diode safely recirculates.",
        },
        {
          id: "viva-plt-2",
          question: "Why do we use two thresholds (DRY_THRESHOLD and WET_THRESHOLD) in firmware?",
          options: [
            "Hysteresis prevents the relay from rapidly chattering on/off around one noisy ADC value",
            "ESP32 ADC requires two separate pins",
            "To double the sampling speed",
            "Because soil sensors output negative voltages",
          ],
          correctIndex: 0,
          explanation: "Hysteresis creates a deadband so minor sensor noise does not weld relay contacts with rapid switching.",
        },
        {
          id: "viva-plt-3",
          question: "Why should the capacitive soil sensor be powered from 3.3V instead of 5V on an ESP32?",
          options: [
            "So its analog output AOUT never exceeds ESP32's 3.3V ADC input limit",
            "Because capacitive probes explode at 5V",
            "ESP32 lacks a 5V pin",
            "3.3V makes water evaporate slower",
          ],
          correctIndex: 0,
          explanation: "ESP32 ADC inputs max out at 3.3V; powering the probe from 3.3V ensures AOUT stays safely inside range.",
        },
      ],
    },
  },
  {
    id: "smart-dustbin",
    label: "Smart Ultrasonic Dustbin (Arduino Uno + HC-SR04 + SG90 Servo)",
    shortTag: "Smart Dustbin",
    mcu: "Arduino Uno",
    description:
      "Touchless smart ultrasonic dustbin built with Arduino Uno R3, an HC-SR04 ultrasonic sensor detecting hand proximity under 20cm, and an SG90 micro servo opening the lid for 4 seconds with smooth sweep control.",
    sampleBlueprint: {
      is_valid_hardware_request: true,
      project_title: "Smart Ultrasonic Dustbin",
      recommended_mcu: "Arduino Uno",
      target_mcu: "Arduino Uno",
      budget_tier: "Student Low-Cost",
      summary:
        "5V-native Arduino Uno touchless lid opener pairing HC-SR04 proximity detection (D5/D6) with an SG90 servo (D9) and bulk 470µF rail decoupling.",
      base_risk_score: 48,
      component_models: ["arduino", "hcsr04", "servo", "breadboard"],
      hazards: [
        {
          id: "haz-bin-stall",
          title: "SG90 Lid Jam Stall Current Can Reset Arduino Uno",
          severity: "critical",
          category: "Overcurrent / Brownout",
          description:
            "If the dustbin lid binds mechanically, the SG90 pulls up to 650mA — exceeding the USB 500mA fuse or resetting the Uno.",
          fix: "Place a 470µF capacitor across 5V/GND near the servo (or use a separate 5V/1A supply with shared GND) and cap servo angles inside mechanical stops (10°–105°).",
          affectedPins: "SG90 VCC / GND + D9 PWM",
          riskPoints: 28,
        },
        {
          id: "haz-bin-polar",
          title: "Verify SG90 Wire Color Coding (Brown=GND, Red=5V, Orange=SIG)",
          severity: "warning",
          category: "Reverse Polarity",
          description: "Plugging the 3-pin servo header backwards swaps signal and ground.",
          fix: "Always confirm Brown → GND, Red → +5V, Orange → D9.",
          affectedPins: "SG90 3-pin header",
          riskPoints: 12,
        },
        {
          id: "haz-bin-echo-false",
          title: "False Lid Triggers From Single-Sample Ultrasonic Noise",
          severity: "info",
          category: "Signal Filtering",
          description: "Hard walls or acoustic reflections can produce stray <20cm echoes.",
          fix: "Require 3 consecutive readings under 20cm before opening the lid.",
          affectedPins: "D5 TRIG, D6 ECHO",
          riskPoints: 8,
        },
      ],
      pinout_matrix: [
        { componentPin: "HC-SR04 VCC", mcuPin: "Uno 5V (via rail)", wireColor: "Red", voltage: "5.0V", signalType: "PWR", safetyNote: "Uno is 5V native" },
        { componentPin: "HC-SR04 GND", mcuPin: "Uno GND", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Shared ground" },
        { componentPin: "HC-SR04 TRIG", mcuPin: "D5", wireColor: "Cyan", voltage: "5.0V", signalType: "GPIO", safetyNote: "10µs pulse" },
        { componentPin: "HC-SR04 ECHO", mcuPin: "D6", wireColor: "Yellow", voltage: "5.0V", signalType: "GPIO", safetyNote: "No divider needed on 5V Uno" },
        { componentPin: "SG90 Signal (Orange)", mcuPin: "D9 (PWM)", wireColor: "Orange", voltage: "5.0V", signalType: "PWM", safetyNote: "Timer1 Servo.h pin" },
        { componentPin: "SG90 VCC / GND", mcuPin: "5V Rail + 470µF Cap", wireColor: "Red / Brown", voltage: "5.0V", signalType: "PWR", safetyNote: "Keep lid lightweight" },
      ],
      wiring_svg_connections: [
        { id: "w-bin-1", fromComponent: "arduino", fromPin: "5v", toComponent: "breadboard", toPin: "bus5v", wireColor: "Red", signalType: "PWR", voltage: "5.0V", note: "Feed 5V distribution rail with 470µF cap", stepOrder: 1 },
        { id: "w-bin-2", fromComponent: "arduino", fromPin: "gnd", toComponent: "breadboard", toPin: "busgnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Establish common ground bus", stepOrder: 2 },
        { id: "w-bin-3", fromComponent: "arduino", fromPin: "d5", toComponent: "hcsr04", toPin: "trig", wireColor: "Cyan", signalType: "GPIO", voltage: "5.0V", note: "Ultrasonic TRIG on D5", stepOrder: 3 },
        { id: "w-bin-4", fromComponent: "hcsr04", fromPin: "echo", toComponent: "arduino", toPin: "d6", wireColor: "Yellow", signalType: "GPIO", voltage: "5.0V", note: "5V ECHO directly safe on 5V Arduino Uno D6", stepOrder: 4 },
        { id: "w-bin-5", fromComponent: "arduino", fromPin: "d9", toComponent: "servo", toPin: "sig", wireColor: "Orange", signalType: "PWM", voltage: "5.0V", note: "SG90 lid PWM control on D9", stepOrder: 5 },
      ],
      mermaid_diagram: `flowchart LR
  UNO["Arduino Uno R3 (5V)"] -->|"D5 TRIG / D6 ECHO"| US["HC-SR04 Ultrasonic"]
  UNO -->|"D9 PWM"| SRV["SG90 Micro Servo"]
  UNO -->|"+5V + 470uF Cap"| SRV
  UNO -->|"+5V"| US
  UNO --> GND(("Common GND"))
  US --> GND
  SRV --> GND`,
      bom: [
        { part: "Arduino Uno R3", quantity: "1", spec: "ATmega328P 5V", category: "core", purpose: "Main controller", estimated_cost_pkr: 1450, estimated_cost_usd: 5.2, current_ma: 48 },
        { part: "HC-SR04 Ultrasonic Sensor", quantity: "1", spec: "5V, 2–400cm", category: "core", purpose: "Hand proximity trigger", estimated_cost_pkr: 320, estimated_cost_usd: 1.15, current_ma: 15 },
        { part: "SG90 Micro Servo (9g)", quantity: "1", spec: "4.8–6V, 1.8kg·cm", category: "core", purpose: "Opens lightweight lid", estimated_cost_pkr: 380, estimated_cost_usd: 1.35, current_ma: 220 },
        { part: "470µF 16V Electrolytic Cap", quantity: "1", spec: "Low-ESR radial", category: "passive", purpose: "Prevents servo surge reset", estimated_cost_pkr: 40, estimated_cost_usd: 0.15, current_ma: 0 },
        { part: "Half Breadboard + Jumpers", quantity: "1 kit", spec: "400-pt + M-M/M-F", category: "wiring", purpose: "Clean prototyping bus", estimated_cost_pkr: 420, estimated_cost_usd: 1.5, current_ma: 0 },
      ],
      power_budget: {
        total_ma_idle: 68,
        total_ma_peak: 283,
        usb_safe: true,
        recommended_battery: "4x AA NiMH (4.8V) or 5V USB Power Bank",
        estimated_runtime_hours: 18.5,
      },
      firmware_filename: "smart_ultrasonic_dustbin.ino",
      starter_code: `#include <Servo.h>

constexpr int PIN_TRIG = 5, PIN_ECHO = 6, PIN_SERVO = 9;
constexpr int ANGLE_CLOSED = 10, ANGLE_OPEN = 105;
Servo lid;
int hits = 0;

long getDistanceCm() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  unsigned long d = pulseIn(PIN_ECHO, HIGH, 20000UL);
  return d == 0 ? 999 : (long)(d * 0.0343 / 2.0);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  lid.attach(PIN_SERVO);
  lid.write(ANGLE_CLOSED);
  Serial.println("[PINWISE] Smart Dustbin Armed");
}

void loop() {
  long cm = getDistanceCm();
  if (cm < 20) hits++; else hits = 0;
  if (hits >= 3) {
    Serial.printf("[OPEN] hand=%ldcm -> Opening lid\\n", cm);
    lid.write(ANGLE_OPEN);
    delay(3500);
    lid.write(ANGLE_CLOSED);
    hits = 0;
    delay(600);
  }
  delay(80);
}`,
      starter_firmware: {
        language: "cpp",
        framework: "Arduino (Servo.h)",
        filename: "smart_ultrasonic_dustbin.ino",
        code: `#include <Servo.h>

constexpr int PIN_TRIG = 5, PIN_ECHO = 6, PIN_SERVO = 9;
constexpr int ANGLE_CLOSED = 10, ANGLE_OPEN = 105;
Servo lid;
int hits = 0;

long getDistanceCm() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  unsigned long d = pulseIn(PIN_ECHO, HIGH, 20000UL);
  return d == 0 ? 999 : (long)(d * 0.0343 / 2.0);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  lid.attach(PIN_SERVO);
  lid.write(ANGLE_CLOSED);
  Serial.println("[PINWISE] Smart Dustbin Armed");
}

void loop() {
  long cm = getDistanceCm();
  if (cm < 20) hits++; else hits = 0;
  if (hits >= 3) {
    Serial.printf("[OPEN] hand=%ldcm -> Opening lid\\n", cm);
    lid.write(ANGLE_OPEN);
    delay(3500);
    lid.write(ANGLE_CLOSED);
    hits = 0;
    delay(600);
  }
  delay(80);
}`,
      },
      bringup_checklist: [
        { id: "step-bin-1", order: 1, title: "Verify SG90 Color Polarity & 470µF Cap", instruction: "Confirm Brown=GND, Red=+5V, Orange=D9 and capacitor stripe faces GND.", expectedResult: "Zero reverse polarity.", powerState: "POWER_OFF" },
        { id: "step-bin-2", order: 2, title: "Test Ultrasonic Readings Over Serial", instruction: "Wave hand 15cm in front of HC-SR04 with servo horn detached.", expectedResult: "Distance drops smoothly under 20cm.", powerState: "USB_ONLY" },
        { id: "step-bin-3", order: 3, title: "Verify Non-Binding Lid Sweep", instruction: "Attach servo horn at ANGLE_CLOSED (10°) and test open sweep to 105°.", expectedResult: "Lid opens smoothly without straining or resetting Uno.", powerState: "USB_ONLY" },
      ],
      viva_questions: [
        {
          id: "viva-bin-1",
          question: "Why does HC-SR04 ECHO NOT need a voltage divider on Arduino Uno, unlike ESP32?",
          options: [
            "Arduino Uno runs at 5.0V native logic, matching the 5.0V ECHO pulse",
            "Arduino Uno ignores ECHO voltage completely",
            "HC-SR04 lowers its voltage automatically on Uno",
            "Servo.h converts ECHO to 3.3V",
          ],
          correctIndex: 0,
          explanation: "ATmega328P on Arduino Uno operates at 5V Vcc so 5V TTL inputs are natively within spec.",
        },
        {
          id: "viva-bin-2",
          question: "Why should we test servo end-stop angles (10°–105°) before gluing the dustbin lid?",
          options: [
            "Driving a servo past a mechanical stop causes continuous stall current that overheats gears and resets the Uno",
            "Servos cannot move below 10 degrees electronically",
            "Ultrasonic sensors interfere with 180-degree angles",
            "To reduce firmware flash size",
          ],
          correctIndex: 0,
          explanation: "A mechanically blocked servo pulls maximum stall current indefinitely until the gears strip or the 5V supply browns out.",
        },
        {
          id: "viva-bin-3",
          question: "Why does the firmware wait for 3 consecutive <20cm readings before opening?",
          options: [
            "Debouncing filters out stray single-echo ultrasonic reflections",
            "HC-SR04 takes 3 pings to warm up its crystal",
            "Arduino analogWrite needs 3 samples",
            "To slow down the servo motor speed",
          ],
          correctIndex: 0,
          explanation: "Multi-sample confirmation eliminates phantom lid openings caused by ambient acoustic noise.",
        },
      ],
    },
  },
  {
    id: "arduino-servo-arm",
    label: "Arduino 4-DOF Servo Arm (External 5V Buck + Servos + Potentiometers)",
    shortTag: "4-DOF Servo Arm",
    mcu: "Arduino Uno",
    description:
      "Arduino Uno R3 controlling a 4-DOF robotic arm using four 10kΩ rotary potentiometers on A0–A3. Powered by a 12V/7.4V external source stepped down through a dedicated 5V 5A buck converter feeding the servo rail.",
    sampleBlueprint: {
      is_valid_hardware_request: true,
      project_title: "Arduino 4-DOF Servo Arm",
      recommended_mcu: "Arduino Uno",
      target_mcu: "Arduino Uno",
      budget_tier: "Standard Lab",
      summary:
        "Four-axis robotic manipulator controlled via Arduino Uno A0–A3 analog smoothing with an isolated 5V/5A buck servo rail and shared signal ground.",
      base_risk_score: 70,
      component_models: ["arduino", "servo", "breadboard", "lipo"],
      hazards: [
        {
          id: "haz-ard-servo-5v",
          title: "Never Power 4x Servos From Arduino Uno 5V Pin",
          severity: "critical",
          category: "Overcurrent / Thermal",
          description: "Four loaded servos can pull >3.5A peak — instantly blowing the Uno 500mA USB polyfuse or melting breadboard strips.",
          fix: "Feed all 4 servo red VCC leads directly from the external 5V/5A buck converter terminal block.",
          affectedPins: "Buck +5V → Servo Bus (NOT Uno 5V)",
          riskPoints: 38,
        },
        {
          id: "haz-ard-gnd",
          title: "Common Ground Required for Servo PWM Reference",
          severity: "critical",
          category: "Ground Reference",
          description: "Without tying Buck GND to Uno GND, 50Hz PWM pulses float and slam joints into hard stops.",
          fix: "Run a dedicated jumper from Buck GND-OUT to Arduino Uno GND.",
          affectedPins: "Buck GND ↔ Uno GND",
          riskPoints: 24,
        },
        {
          id: "haz-ard-buck-trim",
          title: "Trim Adjustable Buck Converter Before Attaching Servos",
          severity: "warning",
          category: "Overvoltage",
          description: "Adjustable buck converters ship preset near input voltage and can fry 6V-rated servos.",
          fix: "Measure buck VOUT unloaded with a multimeter and adjust to 5.10V before plugging in servos.",
          affectedPins: "Buck VOUT Trim",
          riskPoints: 8,
        },
      ],
      pinout_matrix: [
        { componentPin: "Buck +5.1V Out", mcuPin: "Servo Power Bus (+)", wireColor: "Red", voltage: "5.1V", signalType: "PWR", safetyNote: "Isolated from Uno 5V" },
        { componentPin: "Buck GND Out", mcuPin: "Uno GND + Servo Bus (-)", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Mandatory shared ground" },
        { componentPin: "Servos 1–4 Signal", mcuPin: "D3, D5, D6, D9", wireColor: "Orange", voltage: "5.0V", signalType: "PWM", safetyNote: "50Hz Servo.h PWM" },
        { componentPin: "4x 10kΩ Pot Wipers", mcuPin: "A0, A1, A2, A3", wireColor: "Yellow", voltage: "0–5V", signalType: "ANALOG", safetyNote: "Feed pots from clean Uno 5V" },
      ],
      wiring_svg_connections: [
        { id: "w-arm-1", fromComponent: "lipo", fromPin: "vbat", toComponent: "breadboard", toPin: "bus5v", wireColor: "Red", signalType: "PWR", voltage: "5.1V", note: "External 5V/5A buck feeds dedicated servo power bus", stepOrder: 1 },
        { id: "w-arm-2", fromComponent: "lipo", fromPin: "gnd", toComponent: "arduino", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Tie external buck GND directly to Arduino Uno GND", stepOrder: 2 },
        { id: "w-arm-3", fromComponent: "breadboard", fromPin: "bus5v", toComponent: "servo", toPin: "vcc", wireColor: "Red", signalType: "PWR", voltage: "5.1V", note: "High-current servo VCC rail (isolated from Uno 5V)", stepOrder: 3 },
        { id: "w-arm-4", fromComponent: "arduino", fromPin: "d9", toComponent: "servo", toPin: "sig", wireColor: "Orange", signalType: "PWM", voltage: "5.0V", note: "PWM joint command signal on D9 (plus D3/D5/D6)", stepOrder: 4 },
      ],
      mermaid_diagram: `flowchart LR
  PSU["External Battery / 12V"] --> BUCK["5V 5A Buck Converter"]
  BUCK -->|"+5.1V Bus"| SRV["4x Arm Servos"]
  BUCK -->|"1000uF Cap"| GND(("Common GND"))
  UNO["Arduino Uno R3"] --> GND
  SRV --> GND
  UNO -->|"D3,D5,D6,D9 PWM"| SRV
  POTS["4x 10k Potentiometers"] -->|"A0-A3"| UNO`,
      bom: [
        { part: "Arduino Uno R3", quantity: "1", spec: "ATmega328P 5V", category: "core", purpose: "ADC & 4-ch PWM", estimated_cost_pkr: 1450, estimated_cost_usd: 5.2, current_ma: 48 },
        { part: "4x MG996R / SG90 Servos", quantity: "4", spec: "5V metal/micro gear", category: "core", purpose: "4-DOF arm joints", estimated_cost_pkr: 2600, estimated_cost_usd: 9.3, current_ma: 960 },
        { part: "XL4015 5A DC-DC Buck", quantity: "1", spec: "Tuned to 5.10V", category: "power", purpose: "Isolated high-current rail", estimated_cost_pkr: 520, estimated_cost_usd: 1.85, current_ma: 42 },
        { part: "4x 10kΩ Linear Pots (B10K)", quantity: "4", spec: "Rotary w/ knobs", category: "core", purpose: "Manual joint control", estimated_cost_pkr: 240, estimated_cost_usd: 0.85, current_ma: 4 },
        { part: "1000µF 16V Cap + Terminal Block", quantity: "1 set", spec: "10A screw bus", category: "passive", purpose: "Absorbs multi-servo spikes", estimated_cost_pkr: 220, estimated_cost_usd: 0.8, current_ma: 0 },
      ],
      power_budget: {
        total_ma_idle: 165,
        total_ma_peak: 1054,
        usb_safe: false,
        recommended_battery: "12V 3A Wall Adapter or 2S 2200mAh LiPo + 5V/5A Buck",
        estimated_runtime_hours: 3.1,
      },
      firmware_filename: "arduino_4dof_arm.ino",
      starter_code: `#include <Servo.h>

constexpr int N = 4;
const int SERVO_PINS[N] = {3, 5, 6, 9};
const int POT_PINS[N] = {A0, A1, A2, A3};
Servo joints[N];
float smooth[N] = {90, 90, 90, 90};

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < N; i++) {
    joints[i].attach(SERVO_PINS[i], 550, 2450);
    joints[i].write(90);
  }
  Serial.println("[PINWISE] 4-DOF Arm Centered (90 deg)");
}

void loop() {
  for (int i = 0; i < N; i++) {
    int target = map(analogRead(POT_PINS[i]), 0, 1023, 15, 165);
    smooth[i] += (target - smooth[i]) * 0.18f;
    joints[i].write((int)smooth[i]);
  }
  delay(20);
}`,
      starter_firmware: {
        language: "cpp",
        framework: "Arduino (Servo.h)",
        filename: "arduino_4dof_arm.ino",
        code: `#include <Servo.h>

constexpr int N = 4;
const int SERVO_PINS[N] = {3, 5, 6, 9};
const int POT_PINS[N] = {A0, A1, A2, A3};
Servo joints[N];
float smooth[N] = {90, 90, 90, 90};

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < N; i++) {
    joints[i].attach(SERVO_PINS[i], 550, 2450);
    joints[i].write(90);
  }
  Serial.println("[PINWISE] 4-DOF Arm Centered (90 deg)");
}

void loop() {
  for (int i = 0; i < N; i++) {
    int target = map(analogRead(POT_PINS[i]), 0, 1023, 15, 165);
    smooth[i] += (target - smooth[i]) * 0.18f;
    joints[i].write((int)smooth[i]);
  }
  delay(20);
}`,
      },
      bringup_checklist: [
        { id: "step-ard-1", order: 1, title: "Trim Buck Converter to 5.10V Unloaded", instruction: "Measure VOUT with servos unplugged before enabling the arm.", expectedResult: "Steady 5.05V–5.15V DC.", powerState: "EXTERNAL_POWER" },
        { id: "step-ard-2", order: 2, title: "Verify Servo +5V Isolated From Uno 5V", instruction: "Confirm open circuit between Buck +5V and Uno 5V, and 0Ω between GNDs.", expectedResult: "Isolated +5V rails, unified GND.", powerState: "POWER_OFF" },
        { id: "step-ard-3", order: 3, title: "Center All 4 Servos Before Bolting Horns", instruction: "Power arm with horns removed so joints initialize at 90° safely.", expectedResult: "Smooth midpoint hold with zero jitter.", powerState: "EXTERNAL_POWER" },
      ],
      viva_questions: [
        {
          id: "viva-arm-1",
          question: "Why must the 4 arm servos be powered by an external 5V/5A buck converter instead of Arduino 5V?",
          options: [
            "Simultaneous servo loads exceed the Uno's 500mA polyfuse and linear regulator thermal limit",
            "Arduino 5V outputs 3.3V when Servo.h is imported",
            "Potentiometers consume 4A of current",
            "Buck converters generate the 50Hz PWM signal",
          ],
          correctIndex: 0,
          explanation: "Multiple servos easily draw 2–4A in bursts, tripping USB overcurrent protection or burning the Uno's onboard LDO.",
        },
        {
          id: "viva-arm-2",
          question: "Why should the potentiometers be powered from Uno's clean 5V instead of the noisy servo bus?",
          options: [
            "Servo current spikes cause voltage ripples that make ADC readings jitter if shared with the potentiometer reference",
            "Potentiometers require 12V",
            "Uno A0–A3 cannot read voltages above 1V",
            "Servo buses carry AC current",
          ],
          correctIndex: 0,
          explanation: "Uno's ADC compares A0–A3 against AVCC; feeding pots from the same clean Uno 5V gives ratiometric, noise-free readings.",
        },
        {
          id: "viva-arm-3",
          question: "Why is exponential smoothing (smooth += (target - smooth) * 0.18) applied in loop()?",
          options: [
            "It reduces sudden torque jerks and limits peak inrush current across all 4 joints",
            "It increases PWM frequency to 10kHz",
            "It doubles potentiometer resolution to 20 bits",
            "It disables common ground requirements",
          ],
          correctIndex: 0,
          explanation: "Ramping target angles gently avoids sudden mechanical whiplash and multi-servo current spikes.",
        },
      ],
    },
  },
];

export const FAULT_PRESETS: FaultPreset[] = [
  {
    id: "esp32-brownout",
    label: "ESP32 Brownout Reset",
    shortTag: "BROWNOUT_RST",
    description: "5V rail sag caused by motor inrush current on L298N",
    lines: [
      { text: "ets Jul 29 2019 12:21:46", level: "system" },
      { text: "rst:0xf (BROWNOUT_RESET),boot:0x13 (SPI_FAST_FLASH_BOOT)", level: "error" },
      { text: "[PINWISE] ESP32 Rover Ready — Motors Stopped", level: "info" },
      { text: "[TELEM] dist=84cm -> CRUISE (PWM=165)", level: "info" },
      { text: "Brownout detector was triggered", level: "error" },
      { text: "rst:0xf (BROWNOUT_RESET),boot:0x13 (SPI_FAST_FLASH_BOOT)", level: "error" },
    ],
  },
  {
    id: "i2c-nack-0x3c",
    label: "I2C Sensor NACK at 0x3C",
    shortTag: "I2C_ERROR_AF",
    description: "SSD1306 OLED fails to acknowledge on I2C1 bus",
    lines: [
      { text: "[PINWISE] Scanning I2C1 (PB8/PB9 @ 400kHz)...", level: "system" },
      { text: "[OK] ACK at 0x76 (BMP280 CHIP_ID=0x58)", level: "info" },
      { text: "[ERR] HAL_I2C_IsDeviceReady(0x3C << 1) -> NACK/AF (Code 0x04)", level: "error" },
      { text: "[WARN] SDA rise-time sluggish — verify 4.7k pull-ups to 3.3V", level: "warn" },
      { text: "[ERR] SSD1306_Init() failed: check 0x3C vs 0x3D or swapped SDA/SCL", level: "error" },
    ],
  },
  {
    id: "hcsr04-stuck-high",
    label: "HC-SR04 Echo Stuck High / Floating GND",
    shortTag: "ECHO_TIMEOUT",
    description: "pulseIn() returning 0 continuously due to floating ground or missing divider",
    lines: [
      { text: "[PINWISE] ESP32 Rover Ready — Motors Stopped", level: "system" },
      { text: "[DIAG] digitalRead(GPIO18_ECHO) idle = HIGH (expected LOW)", level: "warn" },
      { text: "[WARN] HC-SR04 echo timeout (pulseIn=0us) — check divider/GND", level: "error" },
      { text: "[TELEM] dist=-1cm -> SAFE_STOP_ENGAGED", level: "warn" },
      { text: "[DIAG] Possible open 2kΩ pull-down or missing HC-SR04 GND jumper", level: "error" },
    ],
  },
];
