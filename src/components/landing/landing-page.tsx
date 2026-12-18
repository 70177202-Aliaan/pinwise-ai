"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

const DroneCircuitScene = dynamic(
  () =>
    import("./drone-circuit-scene").then((mod) => ({
      default: mod.DroneCircuitScene,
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

const CAPABILITIES = [
  {
    index: "01",
    title: "Idea-to-Circuit Architect",
    description:
      "Type any plain project idea. PinWise auto-picks the best MCU, audits 5V/3.3V hazards, maps the breadboard SVG, and exports .ino, .csv, and .png.",
    cta: "Open Architect",
    href: "/studio?tab=architect",
  },
  {
    index: "02",
    title: "Interactive 3D Bench & 32-Part Library",
    description:
      "Step-by-step 3D wiring, click-to-wire pin connections, instant Magic Smoke checks, and virtual power-on testing.",
    cta: "Open 3D Bench",
    href: "/studio?tab=bench3d",
  },
  {
    index: "03",
    title: "Live Bench Co-Pilot",
    description:
      "Single-click webcam board inspection, hands-free voice guidance, Chrome Web Serial UART logs, and built-in Fault Simulator.",
    cta: "Open Live Bench",
    href: "/studio?tab=live",
  },
  {
    index: "04",
    title: "Instructor Sign-Off & Viva Check",
    description:
      "Automated 3-question circuit viva, Lab Readiness Score, and formal white-paper PDF report export.",
    cta: "Open Sign-Off",
    href: "/studio?tab=signoff",
  },
] as const;

const METRICS = [
  { value: "32 3D Parts", detail: "MCUs · Sensors · Drivers · Power" },
  { value: "5 Zero-API Presets", detail: "Instant blueprints · Local cache" },
  { value: "Web Serial Native", detail: "Direct USB UART in Chrome" },
  { value: "Zero Model Training", detail: "Deterministic + Structured AI" },
] as const;

export function LandingPage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);
  const [sceneActive, setSceneActive] = useState(true);

  // Direct DOM refs updated inside the single 3D rAF loop (ZERO React re-renders during scroll!)
  const beat1Ref = useRef<HTMLDivElement>(null);
  const beat2Ref = useRef<HTMLDivElement>(null);
  const beat3Ref = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const progressPctRef = useRef<HTMLSpanElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const lastPctTextRef = useRef<number>(-1);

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
    if (!stage) return;

    const io = new IntersectionObserver(
      (entries) => {
        setSceneActive(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.01 }
    );
    io.observe(stage);

    // Cache layout metrics on mount/resize to avoid forced synchronous reflow on every scroll tick
    let stageTop = 0;
    let maxTravel = 1;

    const measure = () => {
      const rect = stage.getBoundingClientRect();
      stageTop = rect.top + window.scrollY;
      maxTravel = Math.max(1, stage.offsetHeight - window.innerHeight);
      const raw = Math.max(0, Math.min(1, (window.scrollY - stageTop) / maxTravel));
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
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, [handleFrameProgress]);

  return (
    <div className="min-h-screen bg-[#07080A] text-[#F4F6F9]">
      {/* Minimal Sticky Top Navigation (GPU promoted, no expensive full-canvas blur readback) */}
      <header className="fixed inset-x-0 top-0 z-50 h-14 border-b border-white/[0.06] bg-[#07080A]/92 [transform:translateZ(0)]">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center">
            <BrandLogo size={24} className="text-[#F4F6F9]" />
          </Link>

          <nav className="hidden items-center gap-8 text-[13px] text-[#868E9C] md:flex">
            <a
              href="#workflow"
              className="transition-colors hover:text-[#F4F6F9]"
            >
              Workflow
            </a>
            <a
              href="#hardware-stage"
              className="transition-colors hover:text-[#F4F6F9]"
            >
              3D Hardware
            </a>
            <a
              href="#lab-portal"
              className="transition-colors hover:text-[#F4F6F9]"
            >
              Lab Portal
            </a>
          </nav>

          <Link href="/studio" className="btn-primary">
            Launch Studio
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Pinned 3D Drone-Shot Scroll Stage */}
      <section
        id="hardware-stage"
        ref={stageRef}
        className="relative h-[360vh] w-full"
      >
        <div
          className="sticky top-0 h-screen w-full overflow-hidden bg-[#07080A]"
          style={{ contain: "layout style paint" }}
        >
          <DroneCircuitScene
            scrollProgressRef={scrollProgressRef}
            active={sceneActive}
            onFrameProgress={handleFrameProgress}
          />

          {/* Subtle directional vignette strictly for typography contrast */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(7,8,10,0.72) 0%, rgba(7,8,10,0.22) 48%, rgba(7,8,10,0.52) 100%)",
            }}
          />

          {/* BEAT 1 (0.00 - 0.30): Unobstructed Hero */}
          <div
            ref={beat1Ref}
            className="absolute inset-0 flex items-center will-change-[transform,opacity]"
            style={{ opacity: 1, transform: "translate3d(0, 0, 0)" }}
          >
            <div className="mx-auto w-full max-w-7xl px-6">
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#00D4FF]">
                  Hardware Intelligence Platform
                </p>
                <h1 className="mt-4 text-[clamp(40px,5.5vw,76px)] font-semibold leading-[1.02] tracking-[-0.035em] text-[#F4F6F9]">
                  Design, Wire, and Debug Hardware Before Power-On.
                </h1>
                <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-[#A3ABB8]">
                  Audit 5V/3.3V logic hazards, assemble circuits in 3D, and debug
                  live boards over webcam and USB serial from one studio.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link href="/studio" className="btn-primary">
                    Launch Studio
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link href="/studio?tab=bench3d" className="btn-secondary">
                    Explore 3D Bench
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* BEAT 2 (0.30 - 0.65): Low Drone Flyover — Minimal Left Callout */}
          <div
            ref={beat2Ref}
            className="pointer-events-none absolute inset-0 flex items-center will-change-[transform,opacity]"
            style={{ opacity: 0, transform: "translate3d(0, 16px, 0)" }}
          >
            <div className="mx-auto w-full max-w-7xl px-6">
              <div className="max-w-md border-l border-[#00D4FF]/60 pl-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#00D4FF]">
                  01 / Pre-Build Safety &amp; Circuit Mapping
                </p>
                <h2 className="mt-2.5 text-[clamp(26px,3vw,38px)] font-semibold leading-[1.12] tracking-[-0.03em] text-[#F4F6F9]">
                  Catch lethal voltage traps before a single lead is plugged in.
                </h2>
                <p className="mt-3 text-[14px] leading-relaxed text-[#A3ABB8]">
                  Automatic MCU selection, conflict-free pin matrices, and
                  exportable SVG breadboard wiring maps.
                </p>
              </div>
            </div>
          </div>

          {/* BEAT 3 (0.65 - 1.00): Orbit Close-Up — Minimal Right Callout */}
          <div
            ref={beat3Ref}
            className="pointer-events-none absolute inset-0 flex items-center will-change-[transform,opacity]"
            style={{ opacity: 0, transform: "translate3d(0, 16px, 0)" }}
          >
            <div className="mx-auto flex w-full max-w-7xl justify-end px-6">
              <div className="max-w-md border-l border-[#00D4FF]/60 pl-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#00D4FF]">
                  02 / Interactive 3D Assembly &amp; Live Bench AI
                </p>
                <h2 className="mt-2.5 text-[clamp(26px,3vw,38px)] font-semibold leading-[1.12] tracking-[-0.03em] text-[#F4F6F9]">
                  Wire 32 components in 3D, then inspect live hardware over UART.
                </h2>
                <p className="mt-3 text-[14px] leading-relaxed text-[#A3ABB8]">
                  Deterministic click-to-wire checks, virtual power testing,
                  Chrome Web Serial logs, and instant instructor sign-off.
                </p>
              </div>
            </div>
          </div>

          {/* Bottom scroll cue & GPU-composited scaleX hairline progress bar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-7 z-10">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
              <div className="flex items-center gap-3">
                <div className="h-[2px] w-28 overflow-hidden bg-white/10">
                  <div
                    ref={progressBarRef}
                    className="h-full w-full origin-left bg-[#00D4FF] will-change-transform"
                    style={{ transform: "scaleX(0)" }}
                  />
                </div>
                <span
                  ref={progressPctRef}
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#868E9C] tabular"
                >
                  00%
                </span>
              </div>

              <div
                ref={scrollHintRef}
                className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#868E9C] transition-opacity duration-200"
                style={{ opacity: 1 }}
              >
                <span>Scroll to fly through</span>
                <ArrowDown className="h-3.5 w-3.5 text-[#00D4FF]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Below-the-Fold Editorial Feature Showcase */}
      <main className="relative z-10 border-t border-white/[0.08] bg-[#07080A]">
        {/* Section 1: 4 Core Capabilities (2x2 Hairline Bento Grid) */}
        <section id="workflow" className="mx-auto max-w-7xl px-6 py-24">
          <div className="max-w-xl">
            <p className="label-mono">Core Workflow</p>
            <h2 className="mt-3 text-[clamp(28px,3.4vw,44px)] font-semibold leading-[1.08] tracking-[-0.03em] text-[#F4F6F9]">
              Four engineering modules. One unobstructed studio.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 border-l border-t border-white/[0.08] md:grid-cols-2">
            {CAPABILITIES.map((cap) => (
              <div
                key={cap.index}
                className="flex flex-col justify-between border-b border-r border-white/[0.08] bg-[#0E1015]/55 p-8 transition-colors hover:bg-[#0E1015]"
              >
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#00D4FF]">
                    {cap.index} · Module
                  </p>
                  <h3 className="mt-3 text-[20px] font-semibold tracking-[-0.02em] text-[#F4F6F9]">
                    {cap.title}
                  </h3>
                  <p className="mt-3 text-[14px] leading-relaxed text-[#868E9C]">
                    {cap.description}
                  </p>
                </div>

                <div className="mt-8">
                  <Link
                    href={cap.href}
                    className="inline-flex items-center gap-2 text-[13px] font-medium text-[#F4F6F9] transition-colors hover:text-[#00D4FF]"
                  >
                    {cap.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: Compact Architecture Strip & Final CTA */}
        <section
          id="lab-portal"
          className="border-t border-white/[0.08] bg-[#090A0D]"
        >
          <div className="mx-auto max-w-7xl px-6 py-16">
            <div className="grid grid-cols-2 gap-6 border-b border-white/[0.08] pb-14 lg:grid-cols-4">
              {METRICS.map((m) => (
                <div key={m.value}>
                  <p className="font-mono text-[16px] font-medium tracking-[-0.01em] text-[#F4F6F9] tabular">
                    {m.value}
                  </p>
                  <p className="mt-1.5 text-[12px] text-[#868E9C]">
                    {m.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-col items-start justify-between gap-6 pt-14 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-[clamp(22px,2.4vw,30px)] font-semibold tracking-[-0.025em] text-[#F4F6F9]">
                  Ready to verify your next build?
                </h2>
                <p className="mt-1.5 text-[14px] text-[#868E9C]">
                  Start immediately with 5 pre-baked hardware blueprints — zero
                  API key required.
                </p>
              </div>
              <Link href="/studio" className="btn-primary">
                Launch PinWise Studio
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        <footer className="border-t border-white/[0.06] bg-[#07080A]">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-6 py-6 text-[12px] text-[#868E9C] sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <BrandLogo
                size={18}
                className="text-[#F4F6F9]"
                wordmarkClassName="text-[13px] font-medium text-[#F4F6F9]"
              />
              <span className="text-white/20">·</span>
              <span>Robotics &amp; Embedded Lab Assistant</span>
            </div>
            <div className="flex items-center gap-5 font-mono text-[11px]">
              <Link href="/studio?tab=architect" className="hover:text-[#F4F6F9]">
                Architect
              </Link>
              <Link href="/studio?tab=bench3d" className="hover:text-[#F4F6F9]">
                3D Bench
              </Link>
              <Link href="/studio?tab=live" className="hover:text-[#F4F6F9]">
                Live Bench
              </Link>
              <Link href="/studio?tab=signoff" className="hover:text-[#F4F6F9]">
                Sign-Off
              </Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
