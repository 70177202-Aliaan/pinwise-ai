import type { DemoPreset, FaultPreset } from "./types";

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "rfid-door-lock",
    label: "RFID Door Lock",
    shortTag: "RFID Door Lock",
    mcu: "ESP32",
    featured: true,
    description:
      "Smart RFID door lock using an ESP32, an RC522 card reader, a small servo latch, a tiny OLED screen, and a beep buzzer.",
    sampleBlueprint: {
      is_valid_hardware_request: true,
      project_title: "Smart RFID Door Lock",
      recommended_mcu: "ESP32",
      target_mcu: "ESP32",
      budget_tier: "Student Low-Cost",
      summary:
        "Tap an authorized keycard to unlock the servo latch, show status on the OLED screen, and sound a short confirmation beep.",
      base_risk_score: 54,
      component_models: ["esp32", "rfid_rc522", "servo", "oled", "buzzer", "breadboard"],
      components_3d: ["esp32", "rfid_rc522", "servo", "oled", "buzzer", "breadboard"],
      hazards: [
        {
          id: "haz-rfid-3v3",
          title: "RFID reader needs 3.3V power only",
          severity: "critical",
          category: "Power Safety",
          description: "The RC522 reader chip burns out quickly if connected to 5V.",
          fix: "Wire RC522 VCC directly to the ESP32 3V3 pin, never 5V.",
          affectedPins: "RC522 VCC → ESP32 3V3",
          riskPoints: 28,
        },
        {
          id: "haz-rfid-servo-cap",
          title: "Servo surge can restart the board",
          severity: "warning",
          category: "Steady Power",
          description: "Opening the latch draws a brief current spike on the 5V rail.",
          fix: "Place a 470µF capacitor across 5V and GND near the servo.",
          affectedPins: "Servo 5V / GND",
          riskPoints: 16,
        },
        {
          id: "haz-rfid-oled-pins",
          title: "Check OLED VCC and GND order",
          severity: "info",
          category: "Pin Order",
          description: "Some OLED screens swap the first two power pins.",
          fix: "Read the tiny print on the screen before plugging power in.",
          affectedPins: "OLED VCC / GND",
          riskPoints: 10,
        },
      ],
      pinout_matrix: [
        { componentPin: "RFID RC522 3.3V", mcuPin: "ESP32 3V3", wireColor: "Silver", voltage: "3.3V", signalType: "PWR", safetyNote: "3.3V only — never 5V" },
        { componentPin: "RFID RC522 GND", mcuPin: "ESP32 GND", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Shared ground" },
        { componentPin: "RFID RC522 SDA/SS", mcuPin: "GPIO5", wireColor: "White", voltage: "3.3V", signalType: "GPIO", safetyNote: "Card select pin" },
        { componentPin: "RFID RC522 RST", mcuPin: "GPIO18", wireColor: "Slate", voltage: "3.3V", signalType: "GPIO", safetyNote: "Reader reset pin" },
        { componentPin: "SG90 Servo Signal", mcuPin: "GPIO25", wireColor: "Silver", voltage: "3.3V", signalType: "PWM", safetyNote: "Turns lock 0° to 90°" },
        { componentPin: "OLED SDA / SCL", mcuPin: "GPIO21 / GPIO22", wireColor: "Slate", voltage: "3.3V", signalType: "I2C", safetyNote: "Shows Locked / Open" },
        { componentPin: "Active Buzzer I/O", mcuPin: "GPIO26", wireColor: "White", voltage: "3.3V", signalType: "CTRL", safetyNote: "Short beep on scan" },
      ],
      wiring_svg_connections: [
        { id: "w-rfid-1", fromComponent: "esp32", fromPin: "3v3", toComponent: "rfid_rc522", toPin: "vcc", wireColor: "Silver", signalType: "PWR", voltage: "3.3V", note: "Power the RFID reader safely from 3.3V", stepOrder: 1 },
        { id: "w-rfid-2", fromComponent: "esp32", fromPin: "gnd", toComponent: "rfid_rc522", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Connect RFID reader ground to ESP32 ground", stepOrder: 2 },
        { id: "w-rfid-3", fromComponent: "esp32", fromPin: "gpio5", toComponent: "rfid_rc522", toPin: "sda", wireColor: "White", signalType: "GPIO", voltage: "3.3V", note: "Link card reader select pin to GPIO5", stepOrder: 3 },
        { id: "w-rfid-4", fromComponent: "esp32", fromPin: "gpio18", toComponent: "rfid_rc522", toPin: "rst", wireColor: "Slate", signalType: "GPIO", voltage: "3.3V", note: "Link card reader reset pin to GPIO18", stepOrder: 4 },
        { id: "w-rfid-5", fromComponent: "esp32", fromPin: "gpio25", toComponent: "servo", toPin: "sig", wireColor: "Silver", signalType: "PWM", voltage: "3.3V", note: "Control door latch servo from GPIO25", stepOrder: 5 },
        { id: "w-rfid-6", fromComponent: "esp32", fromPin: "sda", toComponent: "oled", toPin: "sda", wireColor: "Slate", signalType: "I2C", voltage: "3.3V", note: "Send lock status text to the OLED screen", stepOrder: 6 },
        { id: "w-rfid-7", fromComponent: "esp32", fromPin: "gpio25", toComponent: "buzzer", toPin: "io", wireColor: "White", signalType: "CTRL", voltage: "3.3V", note: "Beep once on valid card, twice on wrong card", stepOrder: 7 },
      ],
      mermaid_diagram: `flowchart LR
  ESP["ESP32 Board"] -->|"3.3V Power"| RFID["RFID RC522 Reader"]
  ESP -->|"GPIO5 / GPIO18"| RFID
  ESP -->|"GPIO25 Signal"| SRV["SG90 Latch Servo"]
  ESP -->|"I2C Screen"| OLED["0.96 OLED Display"]
  ESP -->|"Beep Signal"| BUZ["Piezo Buzzer"]
  ESP --> GND(("Shared GND"))
  RFID --> GND
  SRV --> GND
  OLED --> GND`,
      bom: [
        { part: "ESP32 DevKit", quantity: "1", spec: "3.3V Wi-Fi Board", category: "core", purpose: "Reads cards and runs lock", estimated_cost_pkr: 1850, estimated_cost_usd: 6.6, current_ma: 120 },
        { part: "RFID RC522 + Keycard", quantity: "1", spec: "3.3V SPI Reader", category: "core", purpose: "Scans tap cards", estimated_cost_pkr: 450, estimated_cost_usd: 1.6, current_ma: 26 },
        { part: "SG90 Micro Servo", quantity: "1", spec: "5V Lock Actuator", category: "core", purpose: "Slides door latch open", estimated_cost_pkr: 380, estimated_cost_usd: 1.35, current_ma: 220 },
        { part: '0.96" I2C OLED Screen', quantity: "1", spec: "3.3V Monochrome", category: "core", purpose: "Shows Locked or Unlocked", estimated_cost_pkr: 780, estimated_cost_usd: 2.8, current_ma: 25 },
        { part: "Active Piezo Buzzer", quantity: "1", spec: "3.3V Beep Module", category: "core", purpose: "Audio card feedback", estimated_cost_pkr: 120, estimated_cost_usd: 0.45, current_ma: 22 },
        { part: "470µF Capacitor + Jumpers", quantity: "1 kit", spec: "16V Cap + Wires", category: "wiring", purpose: "Smooth power + wiring", estimated_cost_pkr: 350, estimated_cost_usd: 1.25, current_ma: 0 },
      ],
      power_budget: {
        total_ma_idle: 171,
        total_ma_peak: 413,
        usb_safe: true,
        recommended_battery: "5V USB Power Bank or 5V 1A Adapter",
        estimated_runtime_hours: 11.5,
      },
      firmware_filename: "esp32_rfid_door_lock.ino",
      starter_code: `#include <SPI.h>
#include <MFRC522.h>
#include <ESP32Servo.h>

constexpr int PIN_SS = 5, PIN_RST = 18;
constexpr int PIN_SERVO = 25, PIN_BUZZER = 26;
MFRC522 rfid(PIN_SS, PIN_RST);
Servo latch;

void beep(int ms) {
  digitalWrite(PIN_BUZZER, HIGH);
  delay(ms);
  digitalWrite(PIN_BUZZER, LOW);
}

void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();
  latch.attach(PIN_SERVO);
  latch.write(0); // Locked
  pinMode(PIN_BUZZER, OUTPUT);
  Serial.println("[READY] Tap an RFID card to unlock");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  Serial.println("[SCAN] Card accepted — unlocking for 3s");
  beep(100);
  latch.write(90);
  delay(3000);
  latch.write(0);
  rfid.PICC_HaltA();
}`,
      starter_firmware: {
        language: "cpp",
        framework: "ESP32 Arduino",
        filename: "esp32_rfid_door_lock.ino",
        code: `#include <SPI.h>
#include <MFRC522.h>
#include <ESP32Servo.h>

constexpr int PIN_SS = 5, PIN_RST = 18;
constexpr int PIN_SERVO = 25, PIN_BUZZER = 26;
MFRC522 rfid(PIN_SS, PIN_RST);
Servo latch;

void beep(int ms) {
  digitalWrite(PIN_BUZZER, HIGH);
  delay(ms);
  digitalWrite(PIN_BUZZER, LOW);
}

void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();
  latch.attach(PIN_SERVO);
  latch.write(0); // Locked
  pinMode(PIN_BUZZER, OUTPUT);
  Serial.println("[READY] Tap an RFID card to unlock");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  Serial.println("[SCAN] Card accepted — unlocking for 3s");
  beep(100);
  latch.write(90);
  delay(3000);
  latch.write(0);
  rfid.PICC_HaltA();
}`,
      },
      bringup_checklist: [
        { id: "step-rfid-1", order: 1, title: "Confirm RFID reader is on 3.3V", instruction: "Double-check that the RC522 power wire plugs into 3V3, not 5V.", expectedResult: "Reader stays cool and safe.", powerState: "POWER_OFF" },
        { id: "step-rfid-2", order: 2, title: "Check shared Ground wires", instruction: "Make sure the board, RFID reader, OLED, and servo all share GND.", expectedResult: "Clean signal readings with no glitches.", powerState: "POWER_OFF" },
        { id: "step-rfid-3", order: 3, title: "Scan a keycard over USB", instruction: "Plug in USB, open Serial Monitor, and tap a card on the reader.", expectedResult: "Card ID prints and buzzer beeps once.", powerState: "USB_ONLY" },
        { id: "step-rfid-4", order: 4, title: "Test smooth latch movement", instruction: "Watch the servo turn to 90° and close back to 0° without resetting.", expectedResult: "Smooth unlock cycle and steady OLED.", powerState: "USB_ONLY" },
      ],
      viva_questions: [
        {
          id: "viva-rfid-1",
          question: "Why must the RC522 RFID reader connect to 3.3V instead of 5V?",
          options: [
            "Its chip is rated for 3.3V only and burns out on 5V",
            "5V makes the card read too slowly",
            "3.3V lets the servo spin twice as fast",
            "ESP32 does not have a 5V pin",
          ],
          correctIndex: 0,
          explanation: "The MFRC522 chip has a 3.6V maximum limit; connecting it to 5V permanently damages it.",
        },
        {
          id: "viva-rfid-2",
          question: "Why add a 470µF capacitor near the door-lock servo power wires?",
          options: [
            "To store a quick burst of power so the board does not reboot when the servo starts",
            "To double the card reading distance",
            "To turn DC power into AC",
            "To silence the piezo buzzer",
          ],
          correctIndex: 0,
          explanation: "Servos pull a brief spike of current when moving; a capacitor keeps the 5V rail steady.",
        },
        {
          id: "viva-rfid-3",
          question: "Why do all sensors and the servo need to share the same Ground (GND) wire?",
          options: [
            "So every part agrees on what 0V is when sending signals",
            "To charge the USB cable faster",
            "To make the OLED screen brighter",
            "Only motors need ground wires",
          ],
          correctIndex: 0,
          explanation: "Signals are measured relative to GND; without shared ground, data wires behave randomly.",
        },
      ],
    },
  },
  {
    id: "plant-watering",
    label: "Plant Watering",
    shortTag: "Plant Watering",
    mcu: "ESP32",
    featured: true,
    description:
      "Automatic plant watering system with an ESP32, a soil moisture probe, and a 5V relay that turns a small water pump on when soil gets dry.",
    sampleBlueprint: {
      is_valid_hardware_request: true,
      project_title: "Automatic Plant Waterer",
      recommended_mcu: "ESP32",
      target_mcu: "ESP32",
      budget_tier: "Student Low-Cost",
      summary:
        "Checks soil moisture every second and safely switches a small water pump on until the pot is moist.",
      base_risk_score: 64,
      component_models: ["esp32", "soil_dht", "relay", "breadboard", "lipo"],
      components_3d: ["esp32", "soil_dht", "relay", "breadboard", "lipo"],
      hazards: [
        {
          id: "haz-plant-flyback",
          title: "Pump shutoff spikes can reset board",
          severity: "critical",
          category: "Motor Protection",
          description: "Turning a water pump off sends a sharp voltage spike back down the wires.",
          fix: "Put a 1N4007 diode across the pump wires with its silver band on +.",
          affectedPins: "Pump + / Pump -",
          riskPoints: 28,
        },
        {
          id: "haz-plant-adc-5v",
          title: "5V soil sensor can overload 3.3V pin",
          severity: "critical",
          category: "Voltage Safety",
          description: "Dry soil drives the output near supply voltage, which must stay under 3.3V.",
          fix: "Power the soil probe from ESP32 3V3 so AOUT stays under 3.3V.",
          affectedPins: "Soil VCC → 3V3, AOUT → GPIO34",
          riskPoints: 24,
        },
        {
          id: "haz-plant-pump-rail",
          title: "Do not run water pump from USB",
          severity: "warning",
          category: "Power Supply",
          description: "Mini pumps draw heavy startup current that shuts off laptop USB ports.",
          fix: "Power the pump through the relay from a separate 5V adapter or battery.",
          affectedPins: "Relay COM / NO → External 5V",
          riskPoints: 12,
        },
      ],
      pinout_matrix: [
        { componentPin: "Soil Probe VCC", mcuPin: "ESP32 3V3", wireColor: "Silver", voltage: "3.3V", signalType: "PWR", safetyNote: "Keeps sensor output safe" },
        { componentPin: "Soil Probe GND", mcuPin: "ESP32 GND", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Shared ground" },
        { componentPin: "Soil Probe AOUT", mcuPin: "GPIO34", wireColor: "White", voltage: "0–3.3V", signalType: "ANALOG", safetyNote: "Reads dry vs wet soil" },
        { componentPin: "Relay Module VCC", mcuPin: "External 5V", wireColor: "White", voltage: "5.0V", signalType: "PWR", safetyNote: "Powers relay switch coil" },
        { componentPin: "Relay Module GND", mcuPin: "ESP32 GND", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Shared ground" },
        { componentPin: "Relay Module IN", mcuPin: "GPIO18", wireColor: "Slate", voltage: "3.3V", signalType: "CTRL", safetyNote: "Turns pump ON or OFF" },
      ],
      wiring_svg_connections: [
        { id: "w-plt-1", fromComponent: "esp32", fromPin: "3v3", toComponent: "soil_dht", toPin: "vcc", wireColor: "Silver", signalType: "PWR", voltage: "3.3V", note: "Power soil probe at 3.3V so readings stay safe", stepOrder: 1 },
        { id: "w-plt-2", fromComponent: "esp32", fromPin: "gnd", toComponent: "soil_dht", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Connect soil probe ground to ESP32 ground", stepOrder: 2 },
        { id: "w-plt-3", fromComponent: "soil_dht", fromPin: "aout", toComponent: "esp32", toPin: "gpio34", wireColor: "White", signalType: "ANALOG", voltage: "0–3.3V", note: "Send soil moisture level to GPIO34", stepOrder: 3 },
        { id: "w-plt-4", fromComponent: "esp32", fromPin: "gnd", toComponent: "relay", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Share ground between ESP32 and relay module", stepOrder: 4 },
        { id: "w-plt-5", fromComponent: "esp32", fromPin: "gpio18", toComponent: "relay", toPin: "in", wireColor: "Slate", signalType: "CTRL", voltage: "3.3V", note: "Use GPIO18 to click the pump relay ON/OFF", stepOrder: 5 },
      ],
      mermaid_diagram: `flowchart LR
  PSU["5V Power Supply"] --> REL["5V Relay Switch"]
  PSU -->|"COM / NO"| PUMP["Mini Water Pump"]
  PUMP --- DIODE["1N4007 Safety Diode"]
  ESP["ESP32 Board"] -->|"3.3V"| SOIL["Soil Moisture Probe"]
  SOIL -->|"GPIO34 Reading"| ESP
  ESP -->|"GPIO18 Switch"| REL
  ESP --> GND(("Shared GND"))
  REL --> GND
  SOIL --> GND`,
      bom: [
        { part: "ESP32 DevKit", quantity: "1", spec: "3.3V Wi-Fi Board", category: "core", purpose: "Reads soil and switches pump", estimated_cost_pkr: 1850, estimated_cost_usd: 6.6, current_ma: 120 },
        { part: "Soil Moisture Probe", quantity: "1", spec: "3.3V Rust-Free", category: "core", purpose: "Checks soil dryness", estimated_cost_pkr: 350, estimated_cost_usd: 1.25, current_ma: 12 },
        { part: "5V Relay + Mini Water Pump", quantity: "1 set", spec: "5V 350mA Pump", category: "power", purpose: "Pumps water when dry", estimated_cost_pkr: 740, estimated_cost_usd: 2.65, current_ma: 425 },
        { part: "1N4007 Diode + 100µF Cap", quantity: "2", spec: "Pump Protection", category: "passive", purpose: "Stops turn-off spikes", estimated_cost_pkr: 60, estimated_cost_usd: 0.25, current_ma: 0 },
        { part: "5V 2A Adapter + Jumpers", quantity: "1 kit", spec: "Power + Wires", category: "wiring", purpose: "Steady pump power", estimated_cost_pkr: 650, estimated_cost_usd: 2.35, current_ma: 0 },
      ],
      power_budget: {
        total_ma_idle: 132,
        total_ma_peak: 557,
        usb_safe: false,
        recommended_battery: "5V 2A Wall Adapter or 7.4V Battery + 5V Buck",
        estimated_runtime_hours: 9.8,
      },
      firmware_filename: "esp32_plant_waterer.ino",
      starter_code: `#include <Arduino.h>

constexpr int PIN_SOIL = 34, PIN_RELAY = 18;
constexpr int DRY_LEVEL = 2450, WET_LEVEL = 1900;
bool pumpOn = false;

void setPump(bool on) {
  pumpOn = on;
  digitalWrite(PIN_RELAY, on ? LOW : HIGH); // Most relays turn ON when LOW
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_RELAY, OUTPUT);
  setPump(false);
  Serial.println("[READY] Plant waterer online — pump OFF");
}

void loop() {
  int val = analogRead(PIN_SOIL);
  if (!pumpOn && val > DRY_LEVEL) {
    setPump(true);
    Serial.printf("[WATER] Soil dry (%d) -> Pump ON\\n", val);
  } else if (pumpOn && val < WET_LEVEL) {
    setPump(false);
    Serial.printf("[WATER] Soil wet (%d) -> Pump OFF\\n", val);
  }
  delay(1000);
}`,
      starter_firmware: {
        language: "cpp",
        framework: "ESP32 Arduino",
        filename: "esp32_plant_waterer.ino",
        code: `#include <Arduino.h>

constexpr int PIN_SOIL = 34, PIN_RELAY = 18;
constexpr int DRY_LEVEL = 2450, WET_LEVEL = 1900;
bool pumpOn = false;

void setPump(bool on) {
  pumpOn = on;
  digitalWrite(PIN_RELAY, on ? LOW : HIGH);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_RELAY, OUTPUT);
  setPump(false);
  Serial.println("[READY] Plant waterer online — pump OFF");
}

void loop() {
  int val = analogRead(PIN_SOIL);
  if (!pumpOn && val > DRY_LEVEL) {
    setPump(true);
    Serial.printf("[WATER] Soil dry (%d) -> Pump ON\\n", val);
  } else if (pumpOn && val < WET_LEVEL) {
    setPump(false);
    Serial.printf("[WATER] Soil wet (%d) -> Pump OFF\\n", val);
  }
  delay(1000);
}`,
      },
      bringup_checklist: [
        { id: "step-plt-1", order: 1, title: "Check diode direction on pump", instruction: "Make sure the silver stripe on the 1N4007 diode points toward pump +.", expectedResult: "Diode protects against shutoff spikes without shorting.", powerState: "POWER_OFF" },
        { id: "step-plt-2", order: 2, title: "Confirm soil probe is on 3.3V", instruction: "Check that soil probe VCC goes to 3V3 and AOUT goes to GPIO34.", expectedResult: "Dry air reading stays safely under 3.3V.", powerState: "USB_ONLY" },
        { id: "step-plt-3", order: 3, title: "Test relay click dry first", instruction: "Trigger the relay before putting the pump in water.", expectedResult: "Clean click sound with zero board restarts.", powerState: "EXTERNAL_POWER" },
        { id: "step-plt-4", order: 4, title: "Dip probe to verify auto-stop", instruction: "Place the probe in damp soil and check that the pump shuts off.", expectedResult: "Pump stops cleanly at the wet threshold.", powerState: "EXTERNAL_POWER" },
      ],
      viva_questions: [
        {
          id: "viva-plt-1",
          question: "Why place a 1N4007 diode across the water pump wires?",
          options: [
            "To safely absorb the voltage spike when the pump turns off",
            "To make water flow faster",
            "To drop 5V down to 3.3V",
            "To measure soil temperature",
          ],
          correctIndex: 0,
          explanation: "Spinning motor coils release a brief high-voltage kick when switched off; the diode catches it safely.",
        },
        {
          id: "viva-plt-2",
          question: "Why use two separate levels (DRY_LEVEL and WET_LEVEL) in code?",
          options: [
            "So the relay does not rapidly click on and off around one borderline reading",
            "Because ESP32 requires two moisture sensors",
            "To run the pump twice as fast",
            "To save memory in C++",
          ],
          correctIndex: 0,
          explanation: "Leaving a gap between turn-on and turn-off levels keeps the relay calm and extends its life.",
        },
        {
          id: "viva-plt-3",
          question: "Why power the soil sensor from 3.3V instead of 5V on an ESP32?",
          options: [
            "So its analog output never goes above ESP32's 3.3V pin limit",
            "Because 5V makes the probe rust immediately",
            "ESP32 has no 5V pin",
            "3.3V doubles the water pressure",
          ],
          correctIndex: 0,
          explanation: "ESP32 analog pins max out at 3.3V; powering the probe from 3.3V keeps the signal inside safe range.",
        },
      ],
    },
  },
  {
    id: "esp32-rover",
    label: "Obstacle Robot",
    shortTag: "Obstacle Robot",
    mcu: "ESP32",
    featured: true,
    description:
      "Two-wheel obstacle-avoiding robot using an ESP32, an L298N motor driver, two DC gear motors, an HC-SR04 distance sensor, and a 7.4V LiPo battery.",
    sampleBlueprint: {
      is_valid_hardware_request: true,
      project_title: "Obstacle-Avoiding Robot",
      recommended_mcu: "ESP32",
      target_mcu: "ESP32",
      budget_tier: "Student Low-Cost",
      summary:
        "Drives two geared wheels with an L298N driver and automatically steers around walls detected by the ultrasonic sensor.",
      base_risk_score: 72,
      component_models: ["esp32", "l298n", "hcsr04", "tt_motor", "breadboard", "lipo"],
      components_3d: ["esp32", "l298n", "hcsr04", "tt_motor", "breadboard", "lipo"],
      hazards: [
        {
          id: "haz-esp-echo-5v",
          title: "5V sensor can damage 3.3V pin",
          severity: "critical",
          category: "Voltage Safety",
          description: "The HC-SR04 ECHO wire sends 5V back, which exceeds ESP32's 3.3V limit.",
          fix: "Add a 1kΩ and 2kΩ resistor on ECHO to drop it to 3.3V.",
          affectedPins: "HC-SR04 ECHO → GPIO18",
          riskPoints: 34,
        },
        {
          id: "haz-esp-common-gnd",
          title: "Missing shared ground between battery and board",
          severity: "critical",
          category: "Ground Wire",
          description: "Without one shared ground wire, motor speed signals behave wildly.",
          fix: "Connect one black wire directly from L298N GND to ESP32 GND.",
          affectedPins: "L298N GND ↔ ESP32 GND",
          riskPoints: 24,
        },
        {
          id: "haz-esp-brownout",
          title: "Motor startup dip can reboot ESP32",
          severity: "warning",
          category: "Steady Power",
          description: "Reversing wheels pulls a sharp battery surge that dips the 5V line.",
          fix: "Put a 470µF capacitor across L298N +12V and GND.",
          affectedPins: "L298N +12V / GND",
          riskPoints: 14,
        },
      ],
      pinout_matrix: [
        { componentPin: "LiPo Battery +7.4V", mcuPin: "L298N +12V VM", wireColor: "Rose", voltage: "7.4V", signalType: "PWR", safetyNote: "Add an ON/OFF switch" },
        { componentPin: "L298N +5V Out", mcuPin: "ESP32 VIN (5V)", wireColor: "White", voltage: "5.0V", signalType: "PWR", safetyNote: "Unplug when flashing USB" },
        { componentPin: "L298N GND", mcuPin: "ESP32 GND", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Required shared ground" },
        { componentPin: "L298N ENA Speed", mcuPin: "GPIO25", wireColor: "Silver", voltage: "3.3V", signalType: "PWM", safetyNote: "Remove ENA jumper cap" },
        { componentPin: "L298N IN1 / IN2", mcuPin: "GPIO26 / GPIO27", wireColor: "Slate", voltage: "3.3V", signalType: "GPIO", safetyNote: "Forward / reverse direction" },
        { componentPin: "HC-SR04 TRIG", mcuPin: "GPIO5", wireColor: "Silver", voltage: "3.3V", signalType: "GPIO", safetyNote: "Starts distance ping" },
        { componentPin: "HC-SR04 ECHO", mcuPin: "GPIO18 (via 1k/2k)", wireColor: "Rose", voltage: "3.3V*", signalType: "GPIO", safetyNote: "Needs 1kΩ + 2kΩ divider" },
      ],
      wiring_svg_connections: [
        { id: "w-esp-1", fromComponent: "lipo", fromPin: "vbat", toComponent: "l298n", toPin: "vm", wireColor: "Rose", signalType: "PWR", voltage: "7.4V", note: "Connect 7.4V battery + to L298N motor power", stepOrder: 1 },
        { id: "w-esp-2", fromComponent: "lipo", fromPin: "gnd", toComponent: "l298n", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Connect battery - to L298N GND", stepOrder: 2 },
        { id: "w-esp-3", fromComponent: "l298n", fromPin: "gnd", toComponent: "esp32", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Link L298N GND to ESP32 GND", stepOrder: 3 },
        { id: "w-esp-4", fromComponent: "l298n", fromPin: "v5", toComponent: "esp32", toPin: "vin", wireColor: "White", signalType: "PWR", voltage: "5.0V", note: "Feed 5V from L298N into ESP32 VIN", stepOrder: 4 },
        { id: "w-esp-5", fromComponent: "l298n", fromPin: "ena", toComponent: "esp32", toPin: "gpio25", wireColor: "Silver", signalType: "PWM", voltage: "3.3V", note: "Control wheel speed from GPIO25", stepOrder: 5 },
        { id: "w-esp-6", fromComponent: "esp32", fromPin: "gpio5", toComponent: "hcsr04", toPin: "trig", wireColor: "Silver", signalType: "GPIO", voltage: "3.3V", note: "Trigger distance reading from GPIO5", stepOrder: 6 },
        { id: "w-esp-7", fromComponent: "hcsr04", fromPin: "echo", toComponent: "breadboard", toPin: "divin", wireColor: "Rose", signalType: "GPIO", voltage: "5.0V", note: "Send 5V ECHO into the 1kΩ / 2kΩ divider first", stepOrder: 7 },
        { id: "w-esp-8", fromComponent: "breadboard", fromPin: "divout", toComponent: "esp32", toPin: "gpio18", wireColor: "White", signalType: "GPIO", voltage: "3.3V", note: "Safe 3.3V ECHO output enters GPIO18", stepOrder: 8 },
      ],
      mermaid_diagram: `flowchart LR
  BAT["7.4V Battery"] --> L298["L298N Motor Driver"]
  BAT --> GND(("Shared GND"))
  L298 -->|"+5V"| ESP["ESP32 Board"]
  L298 -->|"Drive"| MTR["DC Wheel Motors"]
  ESP -->|"GPIO5 TRIG"| US["HC-SR04 Sensor"]
  US -->|"5V ECHO"| DIV["1k / 2k Divider"]
  DIV -->|"3.3V GPIO18"| ESP
  ESP --> GND
  L298 --> GND
  US --> GND`,
      bom: [
        { part: "ESP32 DevKit", quantity: "1", spec: "3.3V Wi-Fi Board", category: "core", purpose: "Main robot brain", estimated_cost_pkr: 1850, estimated_cost_usd: 6.6, current_ma: 120 },
        { part: "L298N Motor Driver", quantity: "1", spec: "Dual H-Bridge", category: "power", purpose: "Drives both wheels", estimated_cost_pkr: 550, estimated_cost_usd: 2.0, current_ma: 85 },
        { part: "2x DC Gear Motors + Wheels", quantity: "2", spec: "6V Robot Wheels", category: "core", purpose: "Moves the robot", estimated_cost_pkr: 700, estimated_cost_usd: 2.5, current_ma: 560 },
        { part: "HC-SR04 Ultrasonic Sensor", quantity: "1", spec: "2–400 cm range", category: "core", purpose: "Detects walls ahead", estimated_cost_pkr: 320, estimated_cost_usd: 1.15, current_ma: 15 },
        { part: "7.4V LiPo Battery Pack", quantity: "1", spec: "1500mAh Rechargeable", category: "power", purpose: "Cordless robot power", estimated_cost_pkr: 2400, estimated_cost_usd: 8.6, current_ma: 0 },
        { part: "1kΩ + 2kΩ Resistors & 470µF Cap", quantity: "1 pack", spec: "Safety Parts", category: "passive", purpose: "3.3V divider + smooth power", estimated_cost_pkr: 150, estimated_cost_usd: 0.55, current_ma: 2 },
      ],
      power_budget: {
        total_ma_idle: 220,
        total_ma_peak: 782,
        usb_safe: false,
        recommended_battery: "7.4V 1500mAh LiPo Battery Pack",
        estimated_runtime_hours: 2.5,
      },
      firmware_filename: "esp32_obstacle_robot.ino",
      starter_code: `#include <Arduino.h>

constexpr int PIN_ENA = 25, PIN_IN1 = 26, PIN_IN2 = 27;
constexpr int PIN_TRIG = 5, PIN_ECHO = 18; // Use 1k/2k divider on ECHO

long getDistanceCm() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  unsigned long d = pulseIn(PIN_ECHO, HIGH, 25000UL);
  return d == 0 ? -1 : (long)(d * 0.0343 / 2.0);
}

void drive(int speed) {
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
  drive(0);
  Serial.println("[READY] Obstacle robot online");
}

void loop() {
  long cm = getDistanceCm();
  if (cm > 0 && cm < 22) {
    drive(-150);
    Serial.printf("[TURN] Wall at %ld cm\\n", cm);
  } else {
    drive(165);
  }
  delay(120);
}`,
      starter_firmware: {
        language: "cpp",
        framework: "ESP32 Arduino",
        filename: "esp32_obstacle_robot.ino",
        code: `#include <Arduino.h>

constexpr int PIN_ENA = 25, PIN_IN1 = 26, PIN_IN2 = 27;
constexpr int PIN_TRIG = 5, PIN_ECHO = 18;

long getDistanceCm() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  unsigned long d = pulseIn(PIN_ECHO, HIGH, 25000UL);
  return d == 0 ? -1 : (long)(d * 0.0343 / 2.0);
}

void drive(int speed) {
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
  drive(0);
  Serial.println("[READY] Obstacle robot online");
}

void loop() {
  long cm = getDistanceCm();
  if (cm > 0 && cm < 22) {
    drive(-150);
    Serial.printf("[TURN] Wall at %ld cm\\n", cm);
  } else {
    drive(165);
  }
  delay(120);
}`,
      },
      bringup_checklist: [
        { id: "step-esp-1", order: 1, title: "Check power wires for shorts", instruction: "With battery unplugged, check that 5V and GND do not touch.", expectedResult: "No short circuit between power and ground.", powerState: "POWER_OFF" },
        { id: "step-esp-2", order: 2, title: "Check 1kΩ and 2kΩ ECHO divider", instruction: "Confirm 1kΩ connects from ECHO to GPIO18 and 2kΩ connects to GND.", expectedResult: "ECHO drops safely from 5V to 3.3V.", powerState: "POWER_OFF" },
        { id: "step-esp-3", order: 3, title: "Confirm shared ground wire", instruction: "Verify one ground wire joins L298N, ESP32, and the distance sensor.", expectedResult: "All grounds connected cleanly.", powerState: "POWER_OFF" },
        { id: "step-esp-4", order: 4, title: "Test distance sensor over USB first", instruction: "Leave the battery OFF and check cm readings in Serial Monitor.", expectedResult: "Steady distance numbers as you move your hand.", powerState: "USB_ONLY" },
      ],
      viva_questions: [
        {
          id: "viva-esp-1",
          question: "Why put a 1kΩ and 2kΩ resistor between HC-SR04 ECHO and ESP32 GPIO18?",
          options: [
            "To make the sound waves travel further",
            "Because ECHO sends 5V while ESP32 pins only handle 3.3V safely",
            "To speed up the USB port",
            "To recharge the battery",
          ],
          correctIndex: 1,
          explanation: "ESP32 pins are 3.3V max; a 1kΩ and 2kΩ divider lowers 5V safely down to 3.33V.",
        },
        {
          id: "viva-esp-2",
          question: "What happens if L298N GND and ESP32 GND are not linked together?",
          options: [
            "The wheels spin smoothly",
            "Control signals float and the motors behave erratically",
            "The sensor works twice as fast",
            "Nothing changes",
          ],
          correctIndex: 1,
          explanation: "Control pins need a shared 0V reference wire so the motor driver can read HIGH and LOW accurately.",
        },
        {
          id: "viva-esp-3",
          question: "Why add a 470µF capacitor across the motor driver power terminals?",
          options: [
            "To smooth out motor startup surges so the ESP32 does not reboot",
            "To step 7.4V up to 12V",
            "To replace the battery switch",
            "To filter ultrasonic noise",
          ],
          correctIndex: 0,
          explanation: "Motors draw a heavy burst when reversing; the capacitor holds power steady during the surge.",
        },
      ],
    },
  },
  {
    id: "gas-leak-alarm",
    label: "Gas Leak Alarm",
    shortTag: "Gas Alarm",
    mcu: "Arduino Uno",
    featured: false,
    description:
      "Kitchen gas and smoke leak alarm using an Arduino Uno, an MQ-2 gas sensor, a live OLED display, and a loud piezo buzzer.",
    sampleBlueprint: {
      is_valid_hardware_request: true,
      project_title: "Smart Gas Leak Alarm",
      recommended_mcu: "Arduino Uno",
      target_mcu: "Arduino Uno",
      budget_tier: "Student Low-Cost",
      summary:
        "Watches air quality continuously with an MQ-2 sensor, displays ppm level on an OLED screen, and sounds an alarm if gas is detected.",
      base_risk_score: 42,
      component_models: ["arduino", "mq2_gas", "oled", "buzzer", "breadboard"],
      components_3d: ["arduino", "mq2_gas", "oled", "buzzer", "breadboard"],
      hazards: [
        {
          id: "haz-gas-warm",
          title: "MQ-2 heater gets warm during use",
          severity: "warning",
          category: "Heat & Power",
          description: "The metal mesh drum heats up to detect gas and needs 30 seconds to settle.",
          fix: "Keep fingers off the metal mesh and wait 30 seconds after power-on.",
          affectedPins: "MQ-2 VCC 5V / GND",
          riskPoints: 22,
        },
        {
          id: "haz-gas-oled",
          title: "Check OLED screen power polarity",
          severity: "info",
          category: "Pin Order",
          description: "Swapping VCC and GND on the OLED screen damages the display.",
          fix: "Match the silkscreen labels to Uno 3.3V and GND carefully.",
          affectedPins: "OLED VCC / GND",
          riskPoints: 12,
        },
      ],
      pinout_matrix: [
        { componentPin: "MQ-2 Gas VCC", mcuPin: "Uno 5V", wireColor: "White", voltage: "5.0V", signalType: "PWR", safetyNote: "Powers internal heater" },
        { componentPin: "MQ-2 Gas GND", mcuPin: "Uno GND", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Shared ground" },
        { componentPin: "MQ-2 Analog AO", mcuPin: "A0", wireColor: "Silver", voltage: "0–5V", signalType: "ANALOG", safetyNote: "Reads gas concentration" },
        { componentPin: "OLED SDA / SCL", mcuPin: "A4 / A5", wireColor: "Slate", voltage: "3.3V", signalType: "I2C", safetyNote: "Shows live gas level" },
        { componentPin: "Buzzer I/O", mcuPin: "D9", wireColor: "White", voltage: "5.0V", signalType: "PWM", safetyNote: "Sounds warning tone" },
      ],
      wiring_svg_connections: [
        { id: "w-gas-1", fromComponent: "arduino", fromPin: "5v", toComponent: "mq2_gas", toPin: "vcc", wireColor: "White", signalType: "PWR", voltage: "5.0V", note: "Feed steady 5V to the MQ-2 gas heater", stepOrder: 1 },
        { id: "w-gas-2", fromComponent: "arduino", fromPin: "gnd", toComponent: "mq2_gas", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Connect MQ-2 ground to Arduino ground", stepOrder: 2 },
        { id: "w-gas-3", fromComponent: "mq2_gas", fromPin: "ao", toComponent: "arduino", toPin: "a0", wireColor: "Silver", signalType: "ANALOG", voltage: "0–5V", note: "Read live gas sensor voltage on A0", stepOrder: 3 },
        { id: "w-gas-4", fromComponent: "arduino", fromPin: "d9", toComponent: "buzzer", toPin: "io", wireColor: "White", signalType: "PWM", voltage: "5.0V", note: "Sound alarm beep from D9 on gas leak", stepOrder: 4 },
        { id: "w-gas-5", fromComponent: "arduino", fromPin: "d5", toComponent: "oled", toPin: "sda", wireColor: "Slate", signalType: "I2C", voltage: "3.3V", note: "Display air quality reading on OLED", stepOrder: 5 },
      ],
      mermaid_diagram: `flowchart LR
  UNO["Arduino Uno"] -->|"5V Power"| MQ2["MQ-2 Gas Sensor"]
  MQ2 -->|"A0 Reading"| UNO
  UNO -->|"I2C A4/A5"| OLED["0.96 OLED Screen"]
  UNO -->|"D9 Tone"| BUZ["Alarm Buzzer"]
  UNO --> GND(("Shared GND"))
  MQ2 --> GND`,
      bom: [
        { part: "Arduino Uno R3", quantity: "1", spec: "5V Board", category: "core", purpose: "Monitors gas sensor", estimated_cost_pkr: 1450, estimated_cost_usd: 5.2, current_ma: 48 },
        { part: "MQ-2 Gas & Smoke Sensor", quantity: "1", spec: "5V Steel Mesh", category: "core", purpose: "Detects LPG & smoke", estimated_cost_pkr: 380, estimated_cost_usd: 1.35, current_ma: 150 },
        { part: '0.96" OLED Display', quantity: "1", spec: "I2C Monochrome", category: "core", purpose: "Shows live gas score", estimated_cost_pkr: 780, estimated_cost_usd: 2.8, current_ma: 25 },
        { part: "Active Piezo Buzzer", quantity: "1", spec: "5V Alarm", category: "core", purpose: "Sounds leak alert", estimated_cost_pkr: 120, estimated_cost_usd: 0.45, current_ma: 22 },
      ],
      power_budget: {
        total_ma_idle: 223,
        total_ma_peak: 245,
        usb_safe: true,
        recommended_battery: "5V USB Adapter or Power Bank",
        estimated_runtime_hours: 14.0,
      },
      firmware_filename: "uno_gas_leak_alarm.ino",
      starter_code: `constexpr int PIN_GAS = A0, PIN_BUZZER = 9;
constexpr int ALERT_LEVEL = 420;

void setup() {
  Serial.begin(115200);
  pinMode(PIN_BUZZER, OUTPUT);
  Serial.println("[READY] Warming MQ-2 sensor...");
}

void loop() {
  int level = analogRead(PIN_GAS);
  Serial.print("[GAS] level=");
  Serial.println(level);
  if (level > ALERT_LEVEL) {
    tone(PIN_BUZZER, 2200, 200);
  } else {
    noTone(PIN_BUZZER);
  }
  delay(400);
}`,
      starter_firmware: {
        language: "cpp",
        framework: "Arduino C++",
        filename: "uno_gas_leak_alarm.ino",
        code: `constexpr int PIN_GAS = A0, PIN_BUZZER = 9;
constexpr int ALERT_LEVEL = 420;

void setup() {
  Serial.begin(115200);
  pinMode(PIN_BUZZER, OUTPUT);
  Serial.println("[READY] Warming MQ-2 sensor...");
}

void loop() {
  int level = analogRead(PIN_GAS);
  Serial.print("[GAS] level=");
  Serial.println(level);
  if (level > ALERT_LEVEL) {
    tone(PIN_BUZZER, 2200, 200);
  } else {
    noTone(PIN_BUZZER);
  }
  delay(400);
}`,
      },
      bringup_checklist: [
        { id: "step-gas-1", order: 1, title: "Confirm 5V to MQ-2 sensor", instruction: "Verify MQ-2 VCC connects to Uno 5V and AO goes to A0.", expectedResult: "Sensor power LED turns ON.", powerState: "USB_ONLY" },
        { id: "step-gas-2", order: 2, title: "Wait 30s for sensor warm-up", instruction: "Watch Serial Monitor until the clean-air number settles steadily.", expectedResult: "Clean air sits below 250.", powerState: "USB_ONLY" },
        { id: "step-gas-3", order: 3, title: "Check alarm trigger safely", instruction: "Briefly test with a gentle puff of safe test vapor and listen for the beep.", expectedResult: "Buzzer sounds above 420 and stops in fresh air.", powerState: "USB_ONLY" },
      ],
      viva_questions: [
        {
          id: "viva-gas-1",
          question: "Why does the MQ-2 gas sensor feel warm during normal operation?",
          options: [
            "It has a small internal heater needed to sense gas molecules",
            "It is wired backwards",
            "The Arduino voltage is too high",
            "The buzzer is overheating it",
          ],
          correctIndex: 0,
          explanation: "MQ-series gas sensors use a tiny heating coil inside the steel mesh to react cleanly with gases.",
        },
        {
          id: "viva-gas-2",
          question: "Why does Arduino Uno read MQ-2 AO safely without a resistor divider?",
          options: [
            "Arduino Uno runs natively at 5V, matching the 0–5V sensor output",
            "MQ-2 only sends 1V",
            "A0 ignores voltage limits",
            "OLED blocks high voltage",
          ],
          correctIndex: 0,
          explanation: "Arduino Uno analog pins accept 0–5V directly; 3.3V boards like ESP32 would need a divider.",
        },
        {
          id: "viva-gas-3",
          question: "What should you wait for right after powering on an MQ-2 sensor?",
          options: [
            "A short warm-up time so the clean-air reading settles",
            "Reversing the ground wire",
            "Turning off the OLED display",
            "Lowering the USB voltage to 2V",
          ],
          correctIndex: 0,
          explanation: "Cold MQ-2 sensors read artificially high for the first 20–30 seconds until the heater stabilizes.",
        },
      ],
    },
  },
  {
    id: "stm32-weather",
    label: "STM32 Weather Node",
    shortTag: "Weather Node",
    mcu: "STM32",
    featured: false,
    description:
      "Compact weather monitor with an STM32 Blue Pill, a BMP280 air pressure and temperature sensor, and a 0.96 inch OLED display.",
    sampleBlueprint: {
      is_valid_hardware_request: true,
      project_title: "STM32 Weather Station",
      recommended_mcu: "STM32",
      target_mcu: "STM32",
      budget_tier: "Standard Lab",
      summary:
        "Reads live temperature and air pressure over I2C on 3.3V power and shows clean metrics on a pocket OLED display.",
      base_risk_score: 44,
      component_models: ["stm32", "bmp280", "oled", "breadboard"],
      components_3d: ["stm32", "bmp280", "oled", "breadboard"],
      hazards: [
        {
          id: "haz-stm-3v3",
          title: "BMP280 weather chip takes 3.3V only",
          severity: "critical",
          category: "Voltage Safety",
          description: "Bare BMP280 boards have no voltage regulator and burn on 5V.",
          fix: "Power both the BMP280 and OLED strictly from the STM32 3V3 pin.",
          affectedPins: "BMP280 VCC → STM32 3V3",
          riskPoints: 28,
        },
        {
          id: "haz-stm-pullup",
          title: "Add 4.7kΩ pull-ups on I2C wires",
          severity: "warning",
          category: "Clean Signal",
          description: "Missing pull-ups can cause the screen or sensor to stay blank.",
          fix: "Connect 4.7kΩ resistors from PB8 and PB9 up to 3.3V.",
          affectedPins: "PB8 (SCL), PB9 (SDA)",
          riskPoints: 16,
        },
      ],
      pinout_matrix: [
        { componentPin: "BMP280 & OLED VCC", mcuPin: "STM32 3V3", wireColor: "Silver", voltage: "3.3V", signalType: "PWR", safetyNote: "3.3V only" },
        { componentPin: "BMP280 & OLED GND", mcuPin: "STM32 GND", wireColor: "Black", voltage: "0V", signalType: "GND", safetyNote: "Shared ground" },
        { componentPin: "Shared I2C SCL", mcuPin: "PB8 (SCL)", wireColor: "White", voltage: "3.3V", signalType: "I2C", safetyNote: "4.7kΩ pull-up to 3.3V" },
        { componentPin: "Shared I2C SDA", mcuPin: "PB9 (SDA)", wireColor: "Slate", voltage: "3.3V", signalType: "I2C", safetyNote: "4.7kΩ pull-up to 3.3V" },
      ],
      wiring_svg_connections: [
        { id: "w-stm-1", fromComponent: "stm32", fromPin: "3v3", toComponent: "bmp280", toPin: "vcc", wireColor: "Silver", signalType: "PWR", voltage: "3.3V", note: "Power BMP280 weather sensor strictly at 3.3V", stepOrder: 1 },
        { id: "w-stm-2", fromComponent: "stm32", fromPin: "gnd", toComponent: "bmp280", toPin: "gnd", wireColor: "Black", signalType: "GND", voltage: "0V", note: "Connect sensor ground to STM32 ground", stepOrder: 2 },
        { id: "w-stm-3", fromComponent: "stm32", fromPin: "pb8", toComponent: "oled", toPin: "scl", wireColor: "White", signalType: "I2C", voltage: "3.3V", note: "Share I2C clock pin PB8 with OLED and sensor", stepOrder: 3 },
        { id: "w-stm-4", fromComponent: "stm32", fromPin: "pb9", toComponent: "oled", toPin: "sda", wireColor: "Slate", signalType: "I2C", voltage: "3.3V", note: "Share I2C data pin PB9 with OLED and sensor", stepOrder: 4 },
      ],
      mermaid_diagram: `flowchart LR
  MCU["STM32 Blue Pill"] -->|"3.3V Power"| BMP["BMP280 Sensor"]
  MCU -->|"3.3V Power"| OLED["0.96 OLED Screen"]
  MCU ---|"PB8 / PB9 I2C"| BMP
  MCU ---|"PB8 / PB9 I2C"| OLED`,
      bom: [
        { part: "STM32 Blue Pill", quantity: "1", spec: "3.3V ARM Board", category: "core", purpose: "Reads weather data", estimated_cost_pkr: 1350, estimated_cost_usd: 4.8, current_ma: 65 },
        { part: "BMP280 Weather Sensor", quantity: "1", spec: "3.3V I2C 0x76", category: "core", purpose: "Temp & air pressure", estimated_cost_pkr: 420, estimated_cost_usd: 1.5, current_ma: 2 },
        { part: '0.96" OLED Screen', quantity: "1", spec: "3.3V I2C 0x3C", category: "core", purpose: "Live readout", estimated_cost_pkr: 780, estimated_cost_usd: 2.8, current_ma: 25 },
        { part: "4.7kΩ Resistors + Jumpers", quantity: "1 pack", spec: "I2C Pull-Ups", category: "passive", purpose: "Clean I2C bus", estimated_cost_pkr: 120, estimated_cost_usd: 0.45, current_ma: 2 },
      ],
      power_budget: {
        total_ma_idle: 82,
        total_ma_peak: 94,
        usb_safe: true,
        recommended_battery: "USB 5V or small 3.7V battery",
        estimated_runtime_hours: 10.6,
      },
      firmware_filename: "stm32_weather_node.c",
      starter_code: `#include "main.h"
#include <stdio.h>
#include <string.h>

extern I2C_HandleTypeDef hi2c1;
extern UART_HandleTypeDef huart1;

void scan_i2c_devices(void) {
  char msg[48];
  for (uint8_t addr = 0x08; addr < 0x78; addr++) {
    if (HAL_I2C_IsDeviceReady(&hi2c1, (uint16_t)(addr << 1), 2, 10) == HAL_OK) {
      snprintf(msg, sizeof(msg), "[FOUND] I2C device at 0x%02X\\r\\n", addr);
      HAL_UART_Transmit(&huart1, (uint8_t *)msg, (uint16_t)strlen(msg), 100);
    }
  }
}`,
      starter_firmware: {
        language: "c",
        framework: "STM32Cube HAL",
        filename: "stm32_weather_node.c",
        code: `#include "main.h"
#include <stdio.h>
#include <string.h>

extern I2C_HandleTypeDef hi2c1;
extern UART_HandleTypeDef huart1;

void scan_i2c_devices(void) {
  char msg[48];
  for (uint8_t addr = 0x08; addr < 0x78; addr++) {
    if (HAL_I2C_IsDeviceReady(&hi2c1, (uint16_t)(addr << 1), 2, 10) == HAL_OK) {
      snprintf(msg, sizeof(msg), "[FOUND] I2C device at 0x%02X\\r\\n", addr);
      HAL_UART_Transmit(&huart1, (uint8_t *)msg, (uint16_t)strlen(msg), 100);
    }
  }
}`,
      },
      bringup_checklist: [
        { id: "step-stm-1", order: 1, title: "Confirm 3.3V power only", instruction: "Make sure zero wires touch the 5V pin on the STM32.", expectedResult: "Both modules powered strictly from 3V3.", powerState: "POWER_OFF" },
        { id: "step-stm-2", order: 2, title: "Check SDA and SCL match", instruction: "Verify PB8 goes to SCL and PB9 goes to SDA on both boards.", expectedResult: "I2C scan finds 0x3C and 0x76.", powerState: "USB_ONLY" },
        { id: "step-stm-3", order: 3, title: "Check live screen readout", instruction: "Confirm temperature and pressure update smoothly every second.", expectedResult: "Clear numbers on the OLED.", powerState: "USB_ONLY" },
      ],
      viva_questions: [
        {
          id: "viva-stm-1",
          question: "Why can both the OLED screen and BMP280 share the exact same two I2C wires?",
          options: [
            "Each device has its own address (0x3C and 0x76) so they never clash",
            "They run on different voltages",
            "One uses wireless Bluetooth",
            "I2C ignores addresses",
          ],
          correctIndex: 0,
          explanation: "I2C lets many sensors share SDA and SCL as long as each part has a unique address.",
        },
        {
          id: "viva-stm-2",
          question: "Why must a bare BMP280 never connect to a 5V pin?",
          options: [
            "Its maximum voltage is 3.6V and it has no built-in regulator",
            "5V lowers accuracy slightly",
            "It only accepts AC power",
            "STM32 pins cannot read 5V weather data",
          ],
          correctIndex: 0,
          explanation: "Supplying 5V exceeds the chip's 3.6V limit and destroys it permanently.",
        },
        {
          id: "viva-stm-3",
          question: "What usually causes an I2C device not to respond at 0x3C?",
          options: [
            "Swapped SDA and SCL wires, loose power, or missing pull-up resistors",
            "Using a short USB cable",
            "Setting temperature to Celsius",
            "Placing the breadboard flat",
          ],
          correctIndex: 0,
          explanation: "Swapped SDA/SCL wires or loose power are the most common reasons an I2C screen stays blank.",
        },
      ],
    },
  },
];

export const FEATURED_PRESETS = DEMO_PRESETS.filter((p) => p.featured);

export const FAULT_SIMULATOR_PRESETS: FaultPreset[] = [
  {
    id: "fault-brownout",
    label: "Board keeps restarting (Power Drop)",
    shortTag: "Power Drop",
    description: "Simulates the board resetting whenever a motor or servo turns on.",
    lines: [
      { text: "[BOOT] ESP32 starting up...", level: "info" },
      { text: "[MOTOR] Starting wheels at speed 200", level: "info" },
      { text: "[ERROR] Brownout detector triggered — voltage dipped below 4.3V", level: "error" },
      { text: "[BOOT] Board restarted automatically (check battery / 470µF cap)", level: "warn" },
    ],
  },
  {
    id: "fault-i2c-nack",
    label: "OLED screen blank (I2C Not Found)",
    shortTag: "Screen Blank",
    description: "Simulates swapped SDA/SCL wires or a loose screen connection.",
    lines: [
      { text: "[SCAN] Looking for OLED display at address 0x3C...", level: "info" },
      { text: "[ERROR] No reply from 0x3C — check SDA, SCL, and 3.3V wires", level: "error" },
      { text: "[HINT] Try swapping SDA and SCL or check loose jumper pins", level: "warn" },
    ],
  },
  {
    id: "fault-hcsr04-stuck",
    label: "Distance stuck at 0 cm (Sensor Timeout)",
    shortTag: "Sensor Timeout",
    description: "Simulates a missing ground wire or reversed divider on the distance sensor.",
    lines: [
      { text: "[SENSOR] Sending distance ping on TRIG...", level: "info" },
      { text: "[WARN] No echo heard — reading timed out (0 cm)", level: "warn" },
      { text: "[ERROR] Check sensor 5V power, shared GND, and 1kΩ / 2kΩ divider", level: "error" },
    ],
  },
];
