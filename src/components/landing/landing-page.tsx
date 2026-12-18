"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { TiltSurface } from "@/components/ui/tilt-surface";
import { getLibraryPart } from "@/lib/hardware-engine";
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

const CAROUSEL_PARTS: ComponentModelId[] = [
  "hcsr04",
  "rfid_rc522",
  "servo",
  "oled",
  "mq2_gas",
  "esp32",
  "stm32",
];

const CAPABILITIES = [
  {
    index: "01",
    title: "Build from Plain English",
    description:
      "Type any hardware idea — like an RFID door lock or plant waterer. PinWise picks the best board, maps every pin, and writes clean starter code.",
    cta: "Open Build Studio",
    href: "/studio?tab=build",
  },
  {
    index: "02",
    title: "Interactive 3D Bench",
    description:
      "Inspect 32 real 3D parts, watch wires connect step by step, explode layers apart, and test power safely before touching real hardware.",
    cta: "Open 3D Bench",
    href: "/studio?tab=bench3d",
  },
  {
    index: "03",
    title: "Live Board Help",
    description:
      "Snap a quick photo of your breadboard, connect over USB Serial, and get clear, plain-English fixes for loose wires or restarts.",
    cta: "Open Live Help",
    href: "/studio?tab=live",
  },
  {
    index: "04",
    title: "Lab Report & Quick Quiz",
    description:
      "Answer three short questions about your circuit, see your readiness score, and print a clean white-paper report for your instructor.",
    cta: "Open Report",
    href: "/studio?tab=report",
  },
] as const;

export function LandingPage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const carouselSectionRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);

  // Strictly one active WebGL context at a time: Hero drone flyover vs Sensor Carousel
  const [droneVisible, setDroneVisible] = useState(true);
  const [carouselVisible, setCarouselVisible] = useState(false);
  const [carouselIdx, setCarouselIdx] = useState(0);

  const beat1Ref = useRef<HTMLDivElement>(null);
  const beat2Ref = useRef<HTMLDivElement>(null);
  const beat3Ref = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const progressPctRef = useRef<HTMLSpanElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const railDot1Ref = useRef<HTMLSpanElement>(null);
  const railDot2Ref = useRef<HTMLSpanElement>(null);
  const railDot3Ref = useRef<HTMLSpanElement>(null);
  const lastPctTextRef = useRef<number>(-1);

  const activePartId = CAROUSEL_PARTS[carouselIdx] ?? "hcsr04";
  const activePart = getLibraryPart(activePartId);

  const stepCarousel = (delta: number) => {
    setCarouselIdx(
      (prev) => (prev + delta + CAROUSEL_PARTS.length) % CAROUSEL_PARTS.length
    );
  };

  const handleFrameProgress = useCallback((sp: number) => {
    const b1 = sp < 0.22 ? 1 : Math.max(0, 1 - (sp - 0.22) / 0.1);
    const b2 = bandOpacity(sp, 0.28, 0.37, 0.57, 0.65);
    const b3 = bandOpacity(sp, 0.64, 0.73, 0.94, 1.02);

    const el1 = beat1Ref.current;
    if (el1) {
      el1.style.opacity = b1.toFixed(3);
      el1.style.transform = `translate3d(0, ${(sp * -34).toFixed(2)}px, 0)`;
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

    // Minimal xl: architectural depth rail (01 · 02 · 03)
    const stageIdx = sp < 0.33 ? 1 : sp < 0.67 ? 2 : 3;
    if (railDot1Ref.current) {
      railDot1Ref.current.style.opacity = stageIdx === 1 ? "1" : "0.32";
    }
    if (railDot2Ref.current) {
      railDot2Ref.current.style.opacity = stageIdx === 2 ? "1" : "0.32";
    }
    if (railDot3Ref.current) {
      railDot3Ref.current.style.opacity = stageIdx === 3 ? "1" : "0.32";
    }
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const carEl = carouselSectionRef.current;
    if (!stage) return;

    const ioStage = new IntersectionObserver(
      (entries) => {
        setDroneVisible(entries[0]?.isIntersecting ?? false);
      },
      { threshold: 0.01 }
    );
    ioStage.observe(stage);

    let ioCar: IntersectionObserver | null = null;
    if (carEl) {
      ioCar = new IntersectionObserver(
        (entries) => {
          setCarouselVisible(entries[0]?.isIntersecting ?? false);
        },
        { threshold: 0.05 }
      );
      ioCar.observe(carEl);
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
      ioCar?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, [handleFrameProgress]);

  // Strictly one active WebGL context at a time: as soon as 3D Parts Carousel enters view,
  // it takes ownership from the hero drone canvas so the 3D sensor always renders immediately.
  const showCarouselCanvas = carouselVisible;
  const showDroneCanvas = droneVisible && !carouselVisible;

  return (
    <div className="min-h-screen bg-[#050608] text-[#F4F6FA]">
      {/* Minimal Floating Header (h-14) */}
      <header className="fixed inset-x-0 top-0 z-50 h-14 border-b border-white/[0.07] bg-[#050608]/92 [transform:translateZ(0)]">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center">
            <BrandLogo size={22} className="text-[#F4F6FA]" />
          </Link>

          <nav className="hidden items-center gap-8 text-[13.5px] font-medium text-[#8D95A5] md:flex">
            <a
              href="#how-it-works"
              className="transition-colors hover:text-[#F4F6FA]"
            >
              How It Works
            </a>
            <a
              href="#parts-3d"
              className="transition-colors hover:text-[#F4F6FA]"
            >
              3D Parts
            </a>
            <a
              href="#lab-report"
              className="transition-colors hover:text-[#F4F6FA]"
            >
              Lab Report
            </a>
          </nav>

          <Link href="/studio" className="btn-primary h-9 px-3.5 text-[13px]">
            Start Building
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>
        </div>
      </header>

      {/* SECTION 1: 320vh Pinned Scroll-to-Fly-Through 3D Hero */}
      <section
        id="hardware-stage"
        ref={stageRef}
        className="relative h-[320vh] w-full"
      >
        <div
          className="sticky top-0 h-screen w-full overflow-hidden bg-[#050608]"
          style={{ contain: "layout style paint" }}
        >
          {showDroneCanvas && (
            <DroneCircuitScene
              scrollProgressRef={scrollProgressRef}
              active={showDroneCanvas}
              onFrameProgress={handleFrameProgress}
            />
          )}

          {/* Directional carbon studio gradient for crisp contrast */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(5,6,8,0.82) 0%, rgba(5,6,8,0.28) 46%, rgba(5,6,8,0.52) 100%)",
            }}
          />

          {/* Ultra-minimal xl: Architectural Side Scroll Telemetry Rail (01 · 02 · 03) */}
          <aside
            aria-hidden="true"
            className="pointer-events-none fixed right-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 xl:flex"
          >
            <span className="h-8 w-px bg-white/[0.08]" />
            <span
              ref={railDot1Ref}
              className="font-mono text-[10.5px] text-[#F4F6FA] transition-opacity duration-200"
              style={{ opacity: 1 }}
            >
              01
            </span>
            <span className="h-4 w-px bg-white/[0.12]" />
            <span
              ref={railDot2Ref}
              className="font-mono text-[10.5px] text-[#F4F6FA] transition-opacity duration-200"
              style={{ opacity: 0.32 }}
            >
              02
            </span>
            <span className="h-4 w-px bg-white/[0.12]" />
            <span
              ref={railDot3Ref}
              className="font-mono text-[10.5px] text-[#F4F6FA] transition-opacity duration-200"
              style={{ opacity: 0.32 }}
            >
              03
            </span>
            <span className="h-8 w-px bg-white/[0.08]" />
          </aside>

          {/* Beat 1: Establishing Drone Shot + Display Headline */}
          <div
            ref={beat1Ref}
            className="absolute inset-0 flex items-center will-change-[transform,opacity]"
            style={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
          >
            <div className="mx-auto w-full max-w-7xl px-6">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 text-[13px] font-medium text-[#8D95A5]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C4D5F2]" />
                  Interactive 3D Electronics &amp; Robotics Studio
                </p>
                <h1 className="font-display display-metallic mt-4 text-[clamp(42px,5.8vw,82px)] font-semibold leading-[0.98]">
                  Design, Wire, and Test Hardware in 3D.
                </h1>
                <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-[#8D95A5]">
                  Describe any circuit in plain English, inspect every wire and
                  sensor in 3D, and catch mistakes before turning on power.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link href="/studio" className="btn-primary">
                    Start Building
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </Link>
                  <Link href="/studio?tab=bench3d" className="btn-secondary">
                    Explore 3D Bench
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Beat 2: Low Signal-Trace Flyover */}
          <div
            ref={beat2Ref}
            className="pointer-events-none absolute inset-0 flex items-center will-change-[transform,opacity]"
            style={{ opacity: 0, transform: "translate3d(0, 16px, 0)" }}
          >
            <div className="mx-auto w-full max-w-7xl px-6">
              <div className="max-w-md border-l border-[#C4D5F2]/55 pl-5">
                <p className="text-[12.5px] font-medium text-[#C4D5F2]">
                  01 · Smart Wiring &amp; Safety Checks
                </p>
                <h2 className="font-display display-metallic mt-2.5 text-[clamp(28px,3.2vw,42px)] font-semibold leading-[1.08]">
                  Spot wrong voltages before a single part burns.
                </h2>
                <p className="mt-3 text-[14px] leading-relaxed text-[#8D95A5]">
                  PinWise warns you about 5V-on-3.3V pins, missing ground wires,
                  and heavy loads — then shows the exact resistor fix.
                </p>
              </div>
            </div>
          </div>

          {/* Beat 3: Sensor Orbit Close-Up */}
          <div
            ref={beat3Ref}
            className="pointer-events-none absolute inset-0 flex items-center will-change-[transform,opacity]"
            style={{ opacity: 0, transform: "translate3d(0, 16px, 0)" }}
          >
            <div className="mx-auto flex w-full max-w-7xl justify-end px-6">
              <div className="max-w-md border-l border-[#C4D5F2]/55 pl-5">
                <p className="text-[12.5px] font-medium text-[#C4D5F2]">
                  02 · Exploded 3D View &amp; Live Board Help
                </p>
                <h2 className="font-display display-metallic mt-2.5 text-[clamp(28px,3.2vw,42px)] font-semibold leading-[1.08]">
                  See every layer clearly, then debug over USB.
                </h2>
                <p className="mt-3 text-[14px] leading-relaxed text-[#8D95A5]">
                  Swap boards in one click, highlight any wire directly in 3D,
                  check your real breadboard with a webcam, and print a lab report.
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Scroll Progress & Cue */}
          <div className="pointer-events-none absolute inset-x-0 bottom-7 z-10">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
              <div className="flex items-center gap-3">
                <div className="h-[1.5px] w-28 overflow-hidden bg-white/10">
                  <div
                    ref={progressBarRef}
                    className="h-full w-full origin-left bg-[#C4D5F2] will-change-transform"
                    style={{ transform: "scaleX(0)" }}
                  />
                </div>
                <span
                  ref={progressPctRef}
                  className="font-mono text-[11px] text-[#8D95A5] tabular"
                >
                  00%
                </span>
              </div>

              <div
                ref={scrollHintRef}
                className="flex items-center gap-2 text-[12.5px] text-[#8D95A5] transition-opacity duration-200"
                style={{ opacity: 1 }}
              >
                <span>Scroll to fly through</span>
                <ArrowDown className="h-3.5 w-3.5 text-[#C4D5F2]" strokeWidth={1.5} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BELOW THE FOLD */}
      <main className="relative z-10 border-t border-white/[0.07] bg-[#050608]">
        {/* Interactive 3D Sensor & Hardware Carousel Banner */}
        <section
          id="parts-3d"
          ref={carouselSectionRef}
          className="mx-auto max-w-7xl px-6 pt-24 pb-16"
        >
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-[13px] font-medium text-[#C4D5F2]">
                3D Parts Showcase
              </p>
              <h2 className="font-display display-metallic mt-2 text-[clamp(28px,3.4vw,44px)] font-semibold leading-[1.06]">
                Inspect real sensors, motors, and boards in 3D.
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepCarousel(-1)}
                aria-label="Previous 3D part"
                className="btn-icon h-9 w-9"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
              </button>
              <span className="font-mono text-[12px] text-[#8D95A5] tabular px-1.5">
                {String(carouselIdx + 1).padStart(2, "0")} /{" "}
                {String(CAROUSEL_PARTS.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={() => stepCarousel(1)}
                aria-label="Next 3D part"
                className="btn-icon h-9 w-9"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>
          </div>

          {/* Part selector strip */}
          <div className="mt-6 flex flex-wrap items-center gap-1.5">
            {CAROUSEL_PARTS.map((cid, idx) => {
              const part = getLibraryPart(cid);
              const active = idx === carouselIdx;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => setCarouselIdx(idx)}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-all ${
                    active
                      ? "border border-white/[0.16] border-t-white/[0.24] bg-[#11141C] text-[#F4F6FA]"
                      : "border border-white/[0.06] bg-[#0B0D12] text-[#8D95A5] hover:border-white/[0.12] hover:text-[#F4F6FA]"
                  }`}
                >
                  {part.shortName}
                </button>
              );
            })}
          </div>

          {/* 3D Tilt Hardware Showcase Banner */}
          <TiltSurface
            maxTiltDeg={2}
            className="machined relative mt-5 h-[360px] w-full overflow-hidden"
          >
            {showCarouselCanvas ? (
              <HardwareBanner3D
                components={[activePartId]}
                soloPart={activePartId}
                active={showCarouselCanvas}
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{
                  backgroundColor: "#07090D",
                  backgroundImage:
                    "linear-gradient(rgba(196,213,242,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(196,213,242,0.03) 1px, transparent 1px)",
                  backgroundSize: "36px 36px",
                }}
              />
            )}

            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, rgba(7,9,13,0.92) 0%, rgba(7,9,13,0.42) 44%, rgba(7,9,13,0.04) 76%)",
              }}
            />

            <div className="pointer-events-none absolute inset-y-0 left-0 flex max-w-md flex-col justify-between p-7">
              <div>
                <p className="inline-flex items-center gap-2 text-[12px] font-medium text-[#8D95A5]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300/90" />
                  Drag to rotate · {activePart.category}
                </p>
                <h3 className="font-display mt-3 text-[26px] font-semibold leading-tight text-[#F4F6FA]">
                  {activePart.name}
                </h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-[#8D95A5]">
                  {activePart.plainSummary}
                </p>
                <p className="mt-4 border-l border-white/[0.14] pl-3 text-[12.5px] leading-relaxed text-[#C4D5F2]">
                  {activePart.dontFryRule}
                </p>
              </div>

              <div className="pointer-events-auto flex items-center gap-4">
                <Link
                  href="/studio?tab=bench3d"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#F4F6FA] transition-colors hover:text-[#C4D5F2]"
                >
                  Open all 32 parts in 3D Bench
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </Link>
              </div>
            </div>

            {/* Clean bottom-right spec readout */}
            <div className="pointer-events-none absolute right-5 bottom-5 hidden items-center gap-4 rounded-lg border border-white/[0.08] bg-[#0B0D12]/90 px-3.5 py-2 sm:flex">
              <div>
                <span className="block text-[10.5px] text-[#525A6B]">Power</span>
                <span className="font-mono text-[12px] text-[#F4F6FA]">
                  {activePart.operatingVoltage}
                </span>
              </div>
              <span className="h-6 w-px bg-white/[0.08]" />
              <div>
                <span className="block text-[10.5px] text-[#525A6B]">Current</span>
                <span className="font-mono text-[12px] text-[#C4D5F2] tabular">
                  {activePart.typicalCurrentMa} mA
                </span>
              </div>
            </div>
          </TiltSurface>
        </section>

        {/* Clean 2x2 Hairline Feature Grid */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-20">
          <div className="max-w-xl">
            <p className="text-[13px] font-medium text-[#C4D5F2]">
              How It Works
            </p>
            <h2 className="font-display display-metallic mt-2 text-[clamp(28px,3.4vw,44px)] font-semibold leading-[1.06]">
              Four simple steps from idea to working hardware.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 border-t border-white/[0.07] md:grid-cols-2">
            {CAPABILITIES.map((cap, idx) => (
              <div
                key={cap.index}
                className={`flex flex-col justify-between border-b border-white/[0.07] p-8 transition-colors hover:bg-[#0B0D12] sm:p-10 ${
                  idx % 2 === 1 ? "md:border-l" : ""
                }`}
              >
                <div>
                  <span className="font-mono text-[12px] text-[#C4D5F2]">
                    {cap.index}
                  </span>
                  <h3 className="font-display mt-3 text-[22px] font-semibold text-[#F4F6FA]">
                    {cap.title}
                  </h3>
                  <p className="mt-3 text-[14.5px] leading-relaxed text-[#8D95A5]">
                    {cap.description}
                  </p>
                </div>

                <div className="mt-8">
                  <Link
                    href={cap.href}
                    className="inline-flex items-center gap-2 text-[13px] font-medium text-[#F4F6FA] transition-colors hover:text-[#C4D5F2]"
                  >
                    {cap.cta}
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Minimal Architectural Footer */}
        <section
          id="lab-report"
          className="border-t border-white/[0.07] bg-[#080A0E]"
        >
          <div className="mx-auto max-w-7xl px-6 py-16">
            <div className="flex flex-col items-start justify-between gap-6 border-b border-white/[0.07] pb-14 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display display-metallic text-[clamp(24px,2.8vw,34px)] font-semibold">
                  Build safer hardware in minutes.
                </h2>
                <p className="mt-2 font-mono text-[12px] text-[#8D95A5]">
                  32 3D Parts · Instant Sample Builds · USB Serial Monitor ·
                  Printable Lab Report
                </p>
              </div>
              <Link href="/studio" className="btn-primary">
                Start Building
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Link>
            </div>

            <footer className="flex flex-col items-start justify-between gap-4 pt-8 text-[12.5px] text-[#525A6B] sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <BrandLogo
                  size={18}
                  className="text-[#F4F6FA]"
                  wordmarkClassName="font-display text-[13.5px] font-semibold text-[#F4F6FA]"
                />
                <span className="text-white/15">·</span>
                <span className="text-[#8D95A5]">
                  3D Electronics &amp; Robotics Lab Assistant
                </span>
              </div>
              <div className="flex items-center gap-6 text-[12.5px] text-[#8D95A5]">
                <Link
                  href="/studio?tab=build"
                  className="transition-colors hover:text-[#F4F6FA]"
                >
                  Build
                </Link>
                <Link
                  href="/studio?tab=bench3d"
                  className="transition-colors hover:text-[#F4F6FA]"
                >
                  3D Bench
                </Link>
                <Link
                  href="/studio?tab=live"
                  className="transition-colors hover:text-[#F4F6FA]"
                >
                  Live Help
                </Link>
                <Link
                  href="/studio?tab=report"
                  className="transition-colors hover:text-[#F4F6FA]"
                >
                  Report
                </Link>
              </div>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
