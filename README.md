<div align="center">

<br />

# ⬡ PinWise

### Hardware Intelligence, 3D Circuit Assembly & Live Robotics Lab Platform

**Design, wire, audit, and debug embedded systems before a single lead is plugged into power.**

<br />

[![Live Demo](https://img.shields.io/badge/Live%20Demo-pinwise--ai.vercel.app-00D4FF?style=flat-square&logo=vercel&logoColor=07080A)](https://pinwise-ai.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-07080A?style=flat-square&logo=nextdotjs&logoColor=F4F6F9)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-07080A?style=flat-square&logo=react&logoColor=00D4FF)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-07080A?style=flat-square&logo=typescript&logoColor=00D4FF)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-3D%20Studio-07080A?style=flat-square&logo=threedotjs&logoColor=F4F6F9)](https://threejs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-07080A?style=flat-square&logo=tailwindcss&logoColor=00D4FF)](https://tailwindcss.com/)
[![Google Gemini](https://img.shields.io/badge/Gemini-2.5%20Flash-07080A?style=flat-square&logo=googlegemini&logoColor=00D4FF)](https://ai.google.dev/)
[![Web Serial](https://img.shields.io/badge/Chrome-Web%20Serial%20API-07080A?style=flat-square&logo=googlechrome&logoColor=10B981)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API)

<br />

[**🚀 Live App**](https://pinwise-ai.vercel.app/) · [**Explore Architecture**](#-system-architecture) · [**Studio Modules**](#-studio-workspaces) · [**32-Part 3D Library**](#-32-part-procedural-3d-library) · [**Zero-Cost API Design**](#-zero-cost--api-safety-architecture) · [**Deploy on Vercel**](#-quick-start--vercel-deployment)

</div>

---

## 📋 Author & Project Details

| Field | Details |
| :--- | :--- |
| **Project Title** | **PinWise** — Two-Role Robotics & Embedded Systems Lab Assistant Platform |
| **Developer** | **Aliaan Shams** |
| **SAP / Roll ID** | `70177202` |
| **Contact Email** | `70177202@student.uol.edu.pk` |
| **GitHub Profile** | [github.com/70177202-Aliaan](https://github.com/70177202-Aliaan) |
| **Repository URL** | [github.com/70177202-Aliaan/pinwise-ai](https://github.com/70177202-Aliaan/pinwise-ai) |
| **Live Deployed Link** | [**https://pinwise-ai.vercel.app/**](https://pinwise-ai.vercel.app/) |
| **Supported MCUs** | `ESP32` · `STM32` · `Arduino Uno` · `Raspberry Pi Pico` |
| **Core Tech Stack** | `Next.js 16 (App Router)` · `React 19` · `TypeScript` · `Tailwind CSS v4` · `Three.js` · `Mermaid` · `Zod` · `@google/genai` |
| **Status** | Production-ready (`0` TypeScript / ESLint / Build errors) |

---

## ✨ Why PinWise?

Hardware lab students routinely fry microcontrollers over avoidable wiring mistakes — feeding `5.0V` HC-SR04 `ECHO` signals into `3.3V` ESP32 GPIOs, forgetting common grounds on L298N motor drivers, pulling ESP32 strapping pins at boot, or pulling stall current from a USB polyfuse.

**PinWise** solves this end-to-end across two lab roles (**Student** + **Instructor**):

1. **Pre-Power Safety Gate:** Audits ideas before power-on, calculates a live **Magic Smoke Risk Score**, and blocks virtual power-on when critical hazards remain unresolved.
2. **Interactive 3D Hardware Bench:** Lets students assemble, step-through, click-to-wire, and virtually power-test **32 procedural 3D electronics parts** directly in the browser.
3. **Live Bench Co-Pilot:** Combines single-snapshot board vision, hands-free voice guidance, Chrome **Web Serial UART** streaming, and a built-in **Demo Fault Simulator**.
4. **Instructor Sign-Off Portal:** Grades a circuit-specific **3-Question Viva Readiness Check** client-side and exports a clean white-paper **PDF Lab Report**.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    A["/ Landing Page\n3D Drone-Shot Scroll World"] -->|Launch Studio| B["/studio Shell\n4 Workspaces + Lab Calc + BYOK API"]

    B --> T1["01 · Architect\nIdea -> Safe Blueprint"]
    B --> T2["02 · 3D Bench\nOrbit + Guided + Click-to-Wire"]
    B --> T3["03 · Live Bench\nSnapshot + Voice + Web Serial"]
    B --> T4["04 · Sign-Off\n3-Q Viva + PDF Lab Report"]

    subgraph LOCAL["Deterministic Client Engine (0 API Calls)"]
        L1["5 Pre-Baked Blueprints\n+ localStorage Project Cache"]
        L2["32-Part Procedural Three.js\n+ Instant Magic-Smoke Wire Rules"]
        L3["Lab Calc (Voltage Divider,\nLED E24, Battery Runtime) & Viva Grader"]
    end

    subgraph SERVER["Server-Side API Routes (Next.js App Router)"]
        S1["POST /api/architect\nStructured JSON Blueprint"]
        S2["POST /api/bench-assist\nSingle Snapshot + Last 25 UART Lines"]
        S3["Gemini 2.5 Flash\nAuto-Fallback -> 2.5 Flash-Lite"]
        S1 --> S3
        S2 --> S3
    end

    T1 --> L1
    T1 -.->|Custom Ideas| S1
    T2 --> L2
    T3 -.->|On-Demand Inspect| S2
    T4 --> L3
```

---

## 🧭 Studio Workspaces

| Route | Workspace | Key Capabilities |
| :--- | :--- | :--- |
| `/` | **3D Drone-Shot Showcase** | Pinned `360vh` Three.js wafer world (`RoomEnvironment` PBR reflections, `InstancedMesh` gold pins, animated cyan/copper PCB trace pulses, scanning HC-SR04 rover turret, glowing OLED) with `IntersectionObserver` auto-pause. |
| `/studio?tab=architect` | **01 · Pre-Build Architect** | Plain-English idea input, `Auto-Pick Best Board (Beginner Mode)`, Budget Tier (`Student Low-Cost` / `Standard Lab` / `Pro`), datasheet upload, **Magic Smoke Risk Meter**, zoomable **2D Breadboard + MCU SVG Circuit Map**, Pinout Table, BOM (`PKR` & `USD`) + Power Budget + Mermaid Diagram, Firmware + Bring-Up Checklist, and one-click **Download Kit** (`.png`, `.svg`, `.ino`/`.c`, `.csv`). |
| `/studio?tab=bench3d` | **02 · Interactive 3D Bench** | Single shared Three.js canvas with smooth `OrbitControls`, slim floating toolbar (`Orbit` · `Guided Steps` · `Click-to-Wire` · `Power ON/OFF` · `Reset Camera` · `Undo Wire`), deterministic `5V → 3.3V` / `VCC–GND` / common-ground checks, and a collapsible right drawer with the **32-Part Library** (Solo 3D Inspection + Add to Bench) and live **Inspector**. |
| `/studio?tab=live` | **03 · Live Bench Co-Pilot** | Explicit single-snapshot Webcam/Photo `Capture & Inspect Board` (zero continuous frame streaming), Chrome **Web Serial UART Monitor** (`9600` / `115200` baud), 3-preset **Demo Fault Simulator**, Web Speech voice I/O + TTS toggle, diagnostic cards, and synced Bring-Up Checklist. |
| `/studio?tab=signoff` | **04 · Instructor Sign-Off** | Clean empty-placeholder Student Name & SAP/Roll ID fields, interactive **3-Question Circuit Viva Readiness Check** (instant client-side grading), live `0–100` **Lab Readiness Score**, Instructor Remarks, and white-paper `@media print` **Print / Save PDF Lab Report**. |

---

## 🧩 32-Part Procedural 3D Library

Every component is generated procedurally in Three.js (`src/lib/three-components.ts`) with **zero external `.glb`/`.gltf` downloads**, accurate pin coordinates for Click-to-Wire, and a dedicated **"Don't Fry It"** electrical safety rule (`src/lib/hardware-engine.ts`):

| Category | Count | Included Procedural 3D Parts |
| :--- | :---: | :--- |
| **MCUs** | `6` | `ESP32-S3 DevKit` · `STM32 Nucleo-64` · `Arduino Uno R3` · `Raspberry Pi Pico` · `ESP8266 NodeMCU v3` · `Arduino Nano V3` |
| **Sensors** | `8` | `HC-SR04 Ultrasonic` · `Capacitive Soil Moisture` · `DHT22 Temp/Humidity` · `BMP280 Barometric I2C` · `MPU-6050 6-DOF IMU` · `HC-SR501 PIR Motion` · `IR Obstacle Sensor` · `LDR Photoresistor` |
| **Motors / Drivers** | `6` | `L298N Dual H-Bridge` · `SG90 Micro Servo` · `MG996R Metal-Gear Servo` · `5V Opto Relay Module` · `TT Dual-Shaft Gear Motor` · `A4988 Stepper Driver` |
| **Displays / Comms** | `6` | `0.96" I2C OLED (SSD1306)` · `16x2 I2C LCD (PCF8574)` · `WS2812B 8-LED Strip` · `HC-05 Bluetooth UART` · `NRF24L01+ 2.4GHz Radio` · `Piezo Buzzer` |
| **Power / Passives** | `6` | `Half Breadboard (400-pt)` · `2S 7.4V LiPo Battery` · `LM2596 5V 3A Buck` · `4-Ch Logic Level Shifter` · `10kΩ Rotary Potentiometer` · `1kΩ / 2kΩ Voltage Divider` |

---

## ⚡ 5 Zero-API Instant Lab Presets

Load any of these complete projects instantaneously with **0 API calls** and **0ms latency**:

| # | Preset Project | Target MCU | Key Safety Hazards Audited |
| :-: | :--- | :---: | :--- |
| **1** | **ESP32 Obstacle-Avoiding Robot** (`L298N + HC-SR04 + 2S LiPo`) | `ESP32` | `5V ECHO → 3.3V GPIO` divider, star common ground, GPIO12 strapping pin |
| **2** | **STM32 Smart Sensor Telemetry Node** (`BMP280 + OLED + UART`) | `STM32` | Bare `3.3V`-only BMP280 rail guard, ST-LINK `PA2/PA3` UART conflict |
| **3** | **Automatic Plant Watering System** (`Soil Sensor + 5V Relay + Pump`) | `ESP32` | Inductive pump back-EMF `1N4007` flyback diode, `3.3V` ADC cap |
| **4** | **Smart Ultrasonic Dustbin** (`HC-SR04 + SG90 Servo`) | `Arduino Uno` | Servo stall brownout isolation, bulk decoupling capacitor |
| **5** | **Arduino 4-DOF Servo Arm** (`External 5V Buck + Pots`) | `Arduino Uno` | `2.5A` multi-servo buck power rail vs. `500mA` USB polyfuse protection |

---

## 🛡️ Zero-Cost & API Safety Architecture

| Protection Layer | Implementation |
| :--- | :--- |
| **Build-Safe Server Init** | `new GoogleGenAI({ apiKey })` is constructed strictly inside `POST` handlers (`src/app/api/*`) — `npm run build` passes with zero real keys present. |
| **Multi-Key Rotation** | Supports comma-separated keys in `GEMINI_API_KEY` (`key1,key2,...`) with automatic key rotation on HTTP `429`. |
| **Auto Flash → Flash-Lite Fallback** | Defaults to `gemini-2.5-flash` and automatically retries with `gemini-2.5-flash-lite` on quota pressure. |
| **Optional BYOK Modal** | Users can save their own free Google AI Studio key in `localStorage` via the Studio `API` button (`x-user-gemini-key` header). |
| **Local Project Cache** | Every custom AI blueprint is cached in `localStorage` so revisiting a project consumes `0` extra API calls. |
| **Single-Snapshot Vision** | Webcam frames are never streamed on a timer — one compressed JPEG is sent only on explicit click of `Capture & Inspect Board`. |

---

## 📁 Project Structure

```text
pinwise-ai/
├── .env.example                           # Dummy placeholder env template (never commit .env.local)
├── src/
│   ├── app/
│   │   ├── page.tsx                       # Page 1: "/" 3D Drone-Shot Scroll Showcase
│   │   ├── studio/page.tsx                # Page 2: "/studio" 4-Tab Engineering Workspace
│   │   ├── workbench/page.tsx             # Legacy route alias -> StudioShell
│   │   └── api/
│   │       ├── architect/route.ts         # POST: Structured JSON hardware blueprint generator
│   │       ├── bench-assist/route.ts      # POST: Single-snapshot + UART root-cause diagnostics
│   │       └── status/route.ts            # GET: Safe server configuration & model status
│   ├── components/
│   │   ├── brand-logo.tsx                 # Flat geometric etched PCB hexagon SVG mark
│   │   ├── landing/                       # DroneCircuitScene (Three.js) + LandingPage
│   │   ├── studio/                        # StudioShell + Bench3DCanvas (OrbitControls) + Bench3DTab
│   │   ├── tools/                         # LabTools (Voltage Divider, LED E24, Battery Runtime)
│   │   └── workbench/                     # Architect, CircuitMapSvg, Mermaid, RiskMeter, LiveBench, SignOff
│   └── lib/
│       ├── hardware-engine.ts             # 32-part specs, deterministic wire rules, calculators, exporters
│       ├── three-components.ts            # Procedural PBR 3D geometry factory for all 32 parts
│       ├── presets.ts                     # 5 Zero-API pre-baked blueprints + 3 UART fault presets
│       ├── gemini-server.ts               # Multi-key rotation + Flash -> Flash-Lite fallback helper
│       ├── schemas.ts                     # Zod validation schemas for API payloads
│       ├── types.ts                       # Shared TypeScript domain contracts
│       └── workbench-context.tsx          # Unified React state for Studio workspaces
```

---

## 🚀 Quick Start & Vercel Deployment

### Run Locally

```bash
git clone https://github.com/70177202-Aliaan/pinwise-ai.git
cd pinwise-ai
npm install
cp .env.example .env.local   # Optional: add your GEMINI_API_KEY for custom AI prompts
npm run dev
```

Open **http://localhost:3000** in Chrome or Edge (recommended for Chrome Web Serial API support).

### Environment Variables (`.env.example`)

```env
GEMINI_API_KEY=your_key_1,optional_backup_key_2
GEMINI_ARCHITECT_MODEL=gemini-2.5-flash
GEMINI_LIVE_MODEL=gemini-2.5-flash
GEMINI_FALLBACK_MODEL=gemini-2.5-flash-lite
```

> **Note:** `.env.local` is strictly excluded via `.gitignore`. All 5 presets, the 32-part 3D Bench, Click-to-Wire safety engine, Demo Fault Simulator, Lab Calculators, and Viva Readiness Check work out of the box with **zero API key configured**.

### Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import `70177202-Aliaan/pinwise-ai`.
2. Add your environment variables (`GEMINI_API_KEY`, `GEMINI_ARCHITECT_MODEL`, `GEMINI_LIVE_MODEL`, `GEMINI_FALLBACK_MODEL`) under **Project Settings → Environment Variables**.
3. Click **Deploy** — Next.js App Router builds cleanly out of the box (Live deployment: [https://pinwise-ai.vercel.app/](https://pinwise-ai.vercel.app/)).
