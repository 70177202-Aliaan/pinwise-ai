# PinWise — Hardware Intelligence & Robotics Lab Platform

PinWise is a two-role Robotics & Embedded Systems engineering platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Three.js**, **Mermaid**, and the **Google GenAI SDK**.

---

## Architecture & Routes

### 1. `/` — 3D Drone-Shot Scroll Showcase
- Lag-free Three.js architectural hardware scene (`RoomEnvironment` + `PMREMGenerator` metallic PBR reflections, `ACESFilmicToneMapping`, `dpr <= 1.5`, `InstancedMesh` GPIO header arrays, recessed cyan/copper animated PCB signal traces, scanning ultrasonic rover turret, glowing SSD1306 OLED).
- Single damped `requestAnimationFrame` drone camera path across 3 scroll beats (`Hero`, `Low Drone Flyover`, `Orbit Close-Up`), automatically paused via `IntersectionObserver` when scrolled past or when the tab is hidden.
- Clean 2×2 hairline capability showcase linking directly into each `/studio` module.

### 2. `/studio` — 4-Tab Engineering Workspace
Slim `48px` top header with Project Switcher (5 zero-API presets + locally cached custom blueprints), 4 underline tabs (`Architect`, `3D Bench`, `Live Bench`, `Sign-Off`), `Lab Calc` modal, `API` BYOK modal, and live safety LED.

- **Architect (`?tab=architect`):** Plain-English idea input, `Auto-Pick Best Board (Beginner Mode)` or explicit MCU (`ESP32`, `STM32`, `Arduino Uno`, `Raspberry Pi Pico`), Budget Tier selector, datasheet/photo upload, 5 zero-API presets, persistent **Magic Smoke Risk Meter**, **Safety Audit**, zoomable **2D Breadboard + MCU SVG Circuit Map**, **Pinout Matrix**, **BOM (PKR & USD) + Power Budget + Mermaid Diagram**, **Starter Firmware + Bring-Up Checklist**, and one-click **Download Kit** (`.png`, `.svg`, `.ino`/`.c`, `.csv`).
- **3D Bench (`?tab=bench3d`):** Single shared Three.js studio with smooth `OrbitControls`, slim floating toolbar (`Orbit`, `Guided Steps`, `Click-to-Wire`, `Power ON/OFF`, `Reset Camera`, `Undo Wire`), deterministic client-side Magic Smoke catcher (`5V → 3.3V`, `VCC–GND` short, missing common ground, ESP32 boot-strap pin traps), and a collapsible right drawer hosting the **32-Part Library** (searchable across `MCUs`, `Sensors`, `Motors/Drivers`, `Displays/Comms`, `Power/Passives` with `"Don't Fry It"` rules, **Solo 3D Inspection**, and **Add to Bench**) plus the live **Inspector**.
- **Live Bench (`?tab=live`):** Explicit single-snapshot Webcam or Photo upload (`Capture & Inspect Board` — never streams continuous frames), Chrome **Web Serial UART Monitor** (`9600` / `115200` baud), 3-preset **Demo Fault Simulator**, hands-free Web Speech voice I/O + TTS toggle, structured Visual & UART Diagnosis cards, and synchronized Bring-Up Checklist.
- **Sign-Off (`?tab=signoff`):** Formal Instructor Portal with clean student placeholders, interactive **3-Question Circuit Viva Readiness Check** (client-side grading), real session audit metrics + `0–100` **Lab Readiness Score**, Instructor Remarks, and white-paper `@media print` **Print / Save PDF Lab Report**.
- **Lab Calc Modal:** 100% client-side Voltage Divider calculator with 4-band IEC resistor color-code SVG, E24 LED resistor calculator, and Battery Runtime calculator.

---

## Zero-Cost & API Key Safety Design

1. **Server-Side Only Initialization:** `new GoogleGenAI({ apiKey })` is constructed strictly inside `POST` handlers in `src/app/api/architect/route.ts` and `src/app/api/bench-assist/route.ts` — `npm run build` succeeds cleanly with zero real keys present.
2. **Multi-Key Rotation + Automatic Flash → Flash-Lite Fallback:** Supports comma-separated keys in `GEMINI_API_KEY` and automatically retries with `GEMINI_FALLBACK_MODEL` (`gemini-2.5-flash-lite`) on `429` quota responses.
3. **Optional BYOK:** Users can optionally store their own Google AI Studio key in `localStorage` via the Studio `API` modal (`x-user-gemini-key` header).
4. **5 Pre-Baked Zero-API Presets & Local Project Cache:** All 5 flagship projects, 32-part 3D bench wiring/power validation, calculators, and Viva grading run locally with 0 API calls, and custom AI blueprints are cached in `localStorage`.

---

## Local Development & Vercel Deployment

```bash
npm install
cp .env.example .env.local   # Optional: add your GEMINI_API_KEY
npm run dev
```

Open `http://localhost:3000`.

### Environment Variables (`.env.example`)
```env
GEMINI_API_KEY=your_key_1,optional_backup_key_2
GEMINI_ARCHITECT_MODEL=gemini-2.5-flash
GEMINI_LIVE_MODEL=gemini-2.5-flash
GEMINI_FALLBACK_MODEL=gemini-2.5-flash-lite
```

### Deploying to Vercel
1. Push this repository to GitHub and import into Vercel.
2. Add `GEMINI_API_KEY`, `GEMINI_ARCHITECT_MODEL`, `GEMINI_LIVE_MODEL`, and `GEMINI_FALLBACK_MODEL` under **Project Settings → Environment Variables**.
3. Deploy — Next.js App Router builds cleanly out of the box.
