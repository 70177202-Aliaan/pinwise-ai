"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import type { ComponentModelId } from "@/lib/types";

const DroneCircuitScene = dynamic(
  () =>
    import("./drone-circuit-scene").then((mod) => ({
      default: mod.DroneCircuitScene,
    })),
  { ssr: false }
);

const HardwareBanner3D = dynamic(
  () =>
    import("@/components/three/hardware-banner-3d").then((mod) => ({
      default: mod.HardwareBanner3D,
    })),
  { ssr: false }
);

function bandOpacity(
  sp: number,
  fadeInStart: number,
  fadeInEnd: number,
  fadeOutStart: number,
  fadeOutEnd: number
): number {
  if (sp <= fadeInStart || sp >= fadeOutEnd) return 0;
  if (sp < fadeInEnd) return (sp - fadeInStart) / (fadeInEnd - fadeInStart);
  if (sp > fadeOutStart)
    return 1 - (sp - fadeOutStart) / (fadeOutEnd - fadeOutStart);
  return 1;
}

const SHOWCASE_ASSEMBLIES: {
  id: string;
  label: string;
  mcu: string;
  peak: string;
  bus: string;
  guard: string;
  summary: string;
  components: ComponentModelId[];
}[] = [
  {
    id: "rover",
    label: "ESP32-S3 Rover",
    mcu: "ESP32-S3",
    peak: "842 mA",
    bus: "PWM · Echo 3.3V",
    guard: "1kΩ / 2kΩ Divider",
    summary:
      "Dual-channel L298N motor stage paired with an HC-SR04 ultrasonic array and isolated 2S LiPo rail.",
    components: ["esp32", "hcsr04", "l298n", "lipo"],
  },
  {
    id: "telemetry",
    label: "STM32 Telemetry Node",
    mcu: "STM32F411",
    peak: "136 mA",
    bus: "I2C 0x76 / 0x3C",
    guard: "3.3V LDO Strict",
    summary:
      "Barometric pressure acquisition over I2C with an SSD1306 telemetry OLED and ST-LINK UART trace.",
    components: ["stm32", "bmp280", "oled", "breadboard"],
  },
  {
    id: "arm",
    label: "Servo Arm",
    mcu: "Arduino Uno",
    peak: "1,480 mA",
    bus: "4× 50Hz PWM",
    guard: "External 5V Buck",
    summary:
      "Multi-axis actuator rig with high-current buck regulation separated cleanly from MCU logic.",
    components: ["arduino", "servo", "buck_5v", "potentiometer"],
  },
];

const CAPABILITIES = [
  {
    index: "01",
    title: "Pre-Build Circuit Architect",
    description:
      "Describe any robot or embedded device in plain language. PinWise selects the ideal MCU, audits voltage hazards, maps the breadboard SVG, and exports firmware and BOM files.",
    cta: "Open Architect",
    href: "/studio?tab=architect",
  },
  {
    index: "02",
    title: "Interactive 3D Bench & 32-Part Library",
    description:
      "Inspect 32 procedural hardware modules, follow guided wire assemblies, click pins to wire live, and run deterministic pre-power safety checks.",
    cta: "Open 3D Bench",
    href: "/studio?tab=bench3d",
  },
  {
    index: "03",
    title: "Live Bench Optical & UART Console",
    description:
      "Capture single board snapshots on demand, stream USB UART telemetry via Chrome Web Serial, and reproduce hardware faults with built-in presets.",
    cta: "Open Live Bench",
    href: "/studio?tab=live",
  },
  {
    index: "04",
    title: "Instructor Sign-Off & Viva Dossier",
    description:
      "Verify comprehension with an automated 3-question circuit viva, compute a 0–100 lab readiness score, and export a white-paper PDF dossier.",
    cta: "Open Sign-Off",
    href: "/studio?tab=signoff",
  },
] as const;

export function LandingPage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const bannerSectionRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);

  // Strictly one active WebGL context at a time: drone stage vs below-the-fold 3D banner
  const [droneVisible, setDroneVisible] = useState(true);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [activeShowcaseId, setActiveShowcaseId] = useState("rover");

  const beat1Ref = useRef<HTMLDivElement>(null);
  const beat2Ref = useRef<HTMLDivElement>(null);
  const beat3Ref = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const progressPctRef = useRef<HTMLSpanElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const lastPctTextRef = useRef<number>(-1);

  const activeShowcase =
    SHOWCASE_ASSEMBLIES.find((a) => a.id === activeShowcaseId) ??
    SHOWCASE_ASSEMBLIES[0];

  const handleFrameProgress = useCallback((sp: number) => {
    const b1 = sp < 0.22 ? 1 : Math.max(0, 1 - (sp - 0.22) / 0.1);
    const b2 = bandOpacity(sp, 0.28, 0.37, 0.57, 0.65);
    const b3 = bandOpacity(sp, 0.64, 0.73, 0.94, 1.02);

    const el1 = beat1Ref.current;
    if (el1) {
      el1.style.opacity = b1.toFixed(3);
      el1.style.transform = `translate3d(0, ${(sp * -36).toFixed(2)}px, 0)`;
      el1.style.pointerEvents = b1 > 0.15 ? "auto" : "none";
    }

    const el2 = beat2Ref.current;
    if (el2) {
      el2.style.opacity = b2.toFixed(3);
      el2.style.transform = `translate3d(0, ${((1 - b2) * 16).toFixed(2)}px, 0)`;
    }

    const el3 = beat3Ref.current;
    if (el3) {
      el3.style.opacity = b3.toFixed(3);
      el3.style.transform = `translate3d(0, ${((1 - b3) * 16).toFixed(2)}px, 0)`;
    }

    const bar = progressBarRef.current;
    if (bar) {
      bar.style.transform = `scaleX(${sp.toFixed(4)})`;
    }

    const pct = Math.round(sp * 100);
    if (pct !== lastPctTextRef.current) {
      lastPctTextRef.current = pct;
      const pctEl = progressPctRef.current;
      if (pctEl) {
        pctEl.textContent = `${String(pct).padStart(2, "0")}%`;
      }
    }

    const hint = scrollHintRef.current;
    if (hint) {
      hint.style.opacity = sp < 0.08 ? "1" : "0";
    }
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const bannerEl = bannerSectionRef.current;
    if (!stage) return;

    const ioStage = new IntersectionObserver(
      (entries) => {
        setDroneVisible(entries[0]?.isIntersecting ?? false);
      },
      { threshold: 0.01 }
    );
    ioStage.observe(stage);

    let ioBanner: IntersectionObserver | null = null;
    if (bannerEl) {
      ioBanner = new IntersectionObserver(
        (entries) => {
          setBannerVisible(entries[0]?.isIntersecting ?? false);
        },
        { threshold: 0.05 }
      );
      ioBanner.observe(bannerEl);
    }

    let stageTop = 0;
    let maxTravel = 1;

    const measure = () => {
      const rect = stage.getBoundingClientRect();
      stageTop = rect.top + window.scrollY;
      maxTravel = Math.max(1, stage.offsetHeight - window.innerHeight);
      const raw = Math.max(
        0,
        Math.min(1, (window.scrollY - stageTop) / maxTravel)
      );
      scrollProgressRef.current = raw;
    };

    const onScroll = () => {
      const raw = (window.scrollY - stageTop) / maxTravel;
      scrollProgressRef.current = raw < 0 ? 0 : raw > 1 ? 1 : raw;
    };

    measure();
    handleFrameProgress(scrollProgressRef.current);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure, { passive: true });

    return () => {
      ioStage.disconnect();
      ioBanner?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, [handleFrameProgress]);

  const showBannerCanvas = bannerVisible && !droneVisible;

  return (
    <div className="min-h-screen bg-[#060709] text-[#F5F6F8]">
      {/* Minimal Floating Header (h-14) */}
      <header className="fixed inset-x-0 top-0 z-50 h-14 border-b border-white/[0.07] bg-[#060709]/92 [transform:translateZ(0)]">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center">
            <BrandLogo size={23} className="text-[#F5F6F8]" />
          </Link>

          <nav className="hidden items-center gap-8 text-[13px] font-medium text-[#8E95A2] md:flex">
            <a
              href="#architecture"
              className="transition-colors hover:text-[#F5F6F8]"
            >
              Architecture
            </a>
            <a
              href="#hardware-showcase"
              className="transition-colors hover:text-[#F5F6F8]"
            >
              3D Hardware
            </a>
            <a
              href="#lab-portal"
              className="transition-colors hover:text-[#F5F6F8]"
            >
              Lab Portal
            </a>
          </nav>

          <Link href="/studio" className="btn-primary">
            Launch Studio
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>
        </div>
      </header>

      {/* SECTION 1: 340vh Pinned 3D Drone Flyover */}
      <section
        id="hardware-stage"
        ref={stageRef}
        className="relative h-[340vh] w-full"
      >
        <div
          className="sticky top-0 h-screen w-full overflow-hidden bg-[#060709]"
          style={{ contain: "layout style paint" }}
        >
          {droneVisible && (
            <DroneCircuitScene
              scrollProgressRef={scrollProgressRef}
              active={droneVisible}
              onFrameProgress={handleFrameProgress}
            />
          )}

          {/* Directional studio gradient strictly for editorial contrast */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(6,7,9,0.78) 0%, rgba(6,7,9,0.26) 46%, rgba(6,7,9,0.52) 100%)",
            }}
          />

          {/* Beat 1: Establishing Aerial Drone Shot + Hero Display */}
          <div
            ref={beat1Ref}
            className="absolute inset-0 flex items-center will-change-[transform,opacity]"
            style={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
          >
            <div className="mx-auto w-full max-w-7xl px-6">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 text-[13px] font-medium text-[#8E95A2]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E2A15F]" />
                  Robotics &amp; Embedded Lab Workstation
                </p>
                <h1 className="font-display mt-4 text-[clamp(42px,5.8vw,82px)] font-semibold leading-[0.98] text-[#F5F6F8]">
                  Engineer Hardware Before Power-On.
                </h1>
                <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-[#8E95A2]">
                  Audit voltage logic hazards, assemble circuits across 32
                  procedural 3D parts, and inspect live boards over USB serial
                  from one precision studio.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link href="/studio" className="btn-primary">
                    Launch Studio
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </Link>
                  <Link href="/studio?tab=bench3d" className="btn-secondary">
                    Inspect 3D Bench
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Beat 2: Low Copper-Trace Flyover */}
          <div
            ref={beat2Ref}
            className="pointer-events-none absolute inset-0 flex items-center will-change-[transform,opacity]"
            style={{ opacity: 0, transform: "translate3d(0, 16px, 0)" }}
          >
            <div className="mx-auto w-full max-w-7xl px-6">
              <div className="max-w-md border-l border-[#E2A15F]/65 pl-5">
                <p className="text-[12.5px] font-medium text-[#E2A15F]">
                  01 · Automated Safety &amp; Circuit Architecture
                </p>
                <h2 className="font-display mt-2.5 text-[clamp(28px,3.2vw,42px)] font-semibold leading-[1.08] text-[#F5F6F8]">
                  Catch lethal voltage mismatches before power touches silicon.
                </h2>
                <p className="mt-3 text-[14px] leading-relaxed text-[#8E95A2]">
                  Automatic MCU selection, verified pinout matrices, and
                  exportable breadboard diagrams built for real lab benches.
                </p>
              </div>
            </div>
          </div>

          {/* Beat 3: Close-Up Robotic Sensor Orbit */}
          <div
            ref={beat3Ref}
            className="pointer-events-none absolute inset-0 flex items-center will-change-[transform,opacity]"
            style={{ opacity: 0, transform: "translate3d(0, 16px, 0)" }}
          >
            <div className="mx-auto flex w-full max-w-7xl justify-end px-6">
              <div className="max-w-md border-l border-[#E2A15F]/65 pl-5">
                <p className="text-[12.5px] font-medium text-[#E2A15F]">
                  02 · Interactive 3D Assembly &amp; Live Bench Telemetry
                </p>
                <h2 className="font-display mt-2.5 text-[clamp(28px,3.2vw,42px)] font-semibold leading-[1.08] text-[#F5F6F8]">
                  Wire in 3D, energize safely, and trace UART logs live.
                </h2>
                <p className="mt-3 text-[14px] leading-relaxed text-[#8E95A2]">
                  Deterministic click-to-wire checks, virtual power gatekeeping,
                  Chrome Web Serial diagnostics, and formal instructor sign-off.
                </p>
              </div>
            </div>
          </div>

          {/* Minimal Copper Scroll Progress & Cue */}
          <div className="pointer-events-none absolute inset-x-0 bottom-7 z-10">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
              <div className="flex items-center gap-3">
                <div className="h-[1.5px] w-28 overflow-hidden bg-white/10">
                  <div
                    ref={progressBarRef}
                    className="h-full w-full origin-left bg-[#E2A15F] will-change-transform"
                    style={{ transform: "scaleX(0)" }}
                  />
                </div>
                <span
                  ref={progressPctRef}
                  className="font-mono text-[11px] text-[#8E95A2] tabular"
                >
                  00%
                </span>
              </div>

              <div
                ref={scrollHintRef}
                className="flex items-center gap-2 text-[12px] text-[#8E95A2] transition-opacity duration-200"
                style={{ opacity: 1 }}
              >
                <span>Scroll to fly through</span>
                <ArrowDown className="h-3.5 w-3.5 text-[#E2A15F]" strokeWidth={1.5} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Interactive 3D Hardware Showcase Banner + 2x2 Architectural Grid */}
      <main className="relative z-10 border-t border-white/[0.07] bg-[#060709]">
        {/* Panoramic Machined-Titanium 3D Showcase Banner */}
        <section
          id="hardware-showcase"
          ref={bannerSectionRef}
          className="mx-auto max-w-7xl px-6 pt-24 pb-16"
        >
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-[13px] font-medium text-[#E2A15F]">
                Interactive 3D Hardware
              </p>
              <h2 className="font-display mt-2 text-[clamp(28px,3.4vw,44px)] font-semibold leading-[1.06] text-[#F5F6F8]">
                Inspect reference assemblies in real time.
              </h2>
            </div>

            {/* Quick Assembly Switcher Pills */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-white/[0.07] bg-[#0C0E12] p-1">
              {SHOWCASE_ASSEMBLIES.map((item) => {
                const active = item.id === activeShowcase.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveShowcaseId(item.id)}
                    className={`cursor-pointer rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                      active
                        ? "bg-[#12151B] text-[#F5F6F8] border border-white/[0.12]"
                        : "border border-transparent text-[#8E95A2] hover:text-[#F5F6F8]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Panoramic 3D Stage */}
          <div className="machined relative mt-7 h-[340px] w-full overflow-hidden">
            {showBannerCanvas ? (
              <HardwareBanner3D
                components={activeShowcase.components}
                active={showBannerCanvas}
                cameraOffset={[0.1, 3.6, 5.2]}
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{
                  backgroundColor: "#0A0C10",
                  backgroundImage:
                    "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
                  backgroundSize: "36px 36px",
                }}
              />
            )}

            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, rgba(10,12,16,0.92) 0%, rgba(10,12,16,0.45) 42%, rgba(10,12,16,0.05) 75%)",
              }}
            />

            {/* Left Editorial Callout Overlay */}
            <div className="pointer-events-none absolute inset-y-0 left-0 flex max-w-md flex-col justify-between p-7">
              <div>
                <p className="inline-flex items-center gap-2 text-[12px] font-medium text-[#8E95A2]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                  Drag horizontally to inspect · Reference assembly
                </p>
                <h3 className="font-display mt-3 text-[26px] font-semibold leading-tight text-[#F5F6F8]">
                  {activeShowcase.label}
                </h3>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#8E95A2]">
                  {activeShowcase.summary}
                </p>
              </div>

              <div className="pointer-events-auto">
                <Link
                  href="/studio?tab=bench3d"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#F5F6F8] transition-colors hover:text-[#E2A15F]"
                >
                  Open full 3D Studio
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </Link>
              </div>
            </div>
          </div>

          {/* Hairline Engineering Spec Strip */}
          <div className="grid grid-cols-2 border-b border-l border-r border-white/[0.07] bg-[#0C0E12] sm:grid-cols-4">
            {[
              { label: "Target MCU", value: activeShowcase.mcu },
              { label: "Peak Load", value: activeShowcase.peak },
              { label: "Primary Bus", value: activeShowcase.bus },
              { label: "Safety Guard", value: activeShowcase.guard },
            ].map((spec, idx) => (
              <div
                key={spec.label}
                className={`px-5 py-3.5 ${idx > 0 ? "border-l border-white/[0.07]" : ""}`}
              >
                <span className="block text-[11.5px] text-[#525866]">
                  {spec.label}
                </span>
                <span className="mt-1 block font-mono text-[13px] font-medium text-[#F5F6F8] tabular">
                  {spec.value}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Clean 2x2 Architectural Hairline Feature Grid (Zero Boxy Cards) */}
        <section id="architecture" className="mx-auto max-w-7xl px-6 py-20">
          <div className="max-w-xl">
            <p className="text-[13px] font-medium text-[#E2A15F]">
              Studio Architecture
            </p>
            <h2 className="font-display mt-2 text-[clamp(28px,3.4vw,44px)] font-semibold leading-[1.06] text-[#F5F6F8]">
              Four precision workspaces. Zero visual noise.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 border-t border-white/[0.07] md:grid-cols-2">
            {CAPABILITIES.map((cap, idx) => (
              <div
                key={cap.index}
                className={`flex flex-col justify-between border-b border-white/[0.07] p-10 transition-colors hover:bg-[#0C0E12] ${
                  idx % 2 === 1 ? "md:border-l" : ""
                }`}
              >
                <div>
                  <span className="font-mono text-[12px] text-[#E2A15F]">
                    {cap.index}
                  </span>
                  <h3 className="font-display mt-3 text-[22px] font-semibold text-[#F5F6F8]">
                    {cap.title}
                  </h3>
                  <p className="mt-3 text-[14.5px] leading-relaxed text-[#8E95A2]">
                    {cap.description}
                  </p>
                </div>

                <div className="mt-8">
                  <Link
                    href={cap.href}
                    className="inline-flex items-center gap-2 text-[13px] font-medium text-[#F5F6F8] transition-colors hover:text-[#E2A15F]"
                  >
                    {cap.cta}
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Minimal Swiss Hardware Footer & Final CTA */}
        <section
          id="lab-portal"
          className="border-t border-white/[0.07] bg-[#090B0E]"
        >
          <div className="mx-auto max-w-7xl px-6 py-16">
            <div className="flex flex-col items-start justify-between gap-6 border-b border-white/[0.07] pb-14 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-[clamp(24px,2.8vw,34px)] font-semibold text-[#F5F6F8]">
                  Verify your next build before power-on.
                </h2>
                <p className="mt-2 font-mono text-[12px] text-[#8E95A2]">
                  32 3D Models · Zero-API Presets · Web Serial Native · Instant
                  PDF Dossier
                </p>
              </div>
              <Link href="/studio" className="btn-primary">
                Launch PinWise Studio
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Link>
            </div>

            <footer className="flex flex-col items-start justify-between gap-4 pt-8 text-[12.5px] text-[#525866] sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <BrandLogo
                  size={18}
                  className="text-[#F5F6F8]"
                  wordmarkClassName="font-display text-[13.5px] font-semibold text-[#F5F6F8]"
                />
                <span className="text-white/15">·</span>
                <span className="text-[#8E95A2]">
                  Hardware Intelligence &amp; Robotics Lab Platform
                </span>
              </div>
              <div className="flex items-center gap-6 text-[12.5px] text-[#8E95A2]">
                <Link
                  href="/studio?tab=architect"
                  className="transition-colors hover:text-[#F5F6F8]"
                >
                  Architect
                </Link>
                <Link
                  href="/studio?tab=bench3d"
                  className="transition-colors hover:text-[#F5F6F8]"
                >
                  3D Bench
                </Link>
                <Link
                  href="/studio?tab=live"
                  className="transition-colors hover:text-[#F5F6F8]"
                >
                  Live Bench
                </Link>
                <Link
                  href="/studio?tab=signoff"
                  className="transition-colors hover:text-[#F5F6F8]"
                >
                  Sign-Off
                </Link>
              </div>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
