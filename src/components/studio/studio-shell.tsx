"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Calculator, Check, KeyRound, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { PreBuildArchitect } from "@/components/workbench/pre-build-architect";
import { LiveBenchCopilot } from "@/components/workbench/live-bench-copilot";
import { InstructorSignOff } from "@/components/workbench/instructor-signoff";
import { LabTools } from "@/components/tools/lab-tools";
import { Bench3DTab } from "./bench-3d-tab";
import { useWorkbench, WorkbenchProvider } from "@/lib/workbench-context";
import type { ApiStatus, StudioTab } from "@/lib/types";

/**
 * Minimal thin-line geometric 3D-isometric micro-icons (zero cliché icons).
 */
function TabIsoIcon({ tab }: { tab: StudioTab }) {
  const cls = "hidden h-3.5 w-3.5 shrink-0 sm:block";
  if (tab === "build") {
    return (
      <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
        <path
          d="M8 2L13.5 5V11L8 14L2.5 11V5L8 2Z"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M8 8V14M8 8L13.5 5M8 8L2.5 5"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeOpacity="0.65"
        />
      </svg>
    );
  }
  if (tab === "bench3d") {
    return (
      <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
        <path
          d="M8 2.2L13.5 5.3L8 8.4L2.5 5.3L8 2.2Z"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M2.5 8.5L8 11.6L13.5 8.5"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.7"
        />
        <path
          d="M2.5 11.3L8 14.2L13.5 11.3"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.45"
        />
      </svg>
    );
  }
  if (tab === "live") {
    return (
      <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
        <rect
          x="2.2"
          y="3.5"
          width="11.6"
          height="9"
          rx="1.6"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path
          d="M4.5 8.4H6.3L7.4 6.1L8.9 10.1L10 8.4H11.6"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden="true">
      <path
        d="M4 2.2H10L12.8 5V13.8H4V2.2Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M6.2 8.2H10.6M6.2 10.8H9.4"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
}

const STUDIO_TABS: { id: StudioTab; label: string }[] = [
  { id: "build", label: "Build" },
  { id: "bench3d", label: "3D Bench" },
  { id: "live", label: "Live Help" },
  { id: "report", label: "Report" },
];

function parseTabParam(raw: string | null): StudioTab {
  if (raw === "bench3d" || raw === "3d" || raw === "vault") return "bench3d";
  if (raw === "live" || raw === "bench") return "live";
  if (raw === "report" || raw === "signoff" || raw === "instructor") return "report";
  return "build";
}

function StudioInner() {
  const {
    activeTab,
    setActiveTab,
    labCalcOpen,
    setLabCalcOpen,
    apiModalOpen,
    setApiModalOpen,
    apiStatus,
    setApiStatus,
    userApiKey,
    updateUserApiKey,
  } = useWorkbench();

  const [byokDraft, setByokDraft] = useState("");
  const [byokSaved, setByokSaved] = useState(false);

  // Smooth sliding machined pill measurements
  const navRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<StudioTab, HTMLButtonElement | null>>({
    build: null,
    bench3d: null,
    live: null,
    report: null,
  });
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const updatePill = () => {
      const btn = btnRefs.current[activeTab];
      if (!btn) return;
      setPillStyle({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
      });
    };
    updatePill();
    const ro = new ResizeObserver(updatePill);
    if (navRef.current) ro.observe(navRef.current);
    window.addEventListener("resize", updatePill, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updatePill);
    };
  }, [activeTab]);

  useEffect(() => {
    let active = true;
    fetch("/api/status")
      .then((r) => r.json())
      .then((data: ApiStatus) => {
        if (active) setApiStatus(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [setApiStatus]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLabCalcOpen(false);
        setApiModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setLabCalcOpen, setApiModalOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("tab") !== activeTab) {
      url.searchParams.set("tab", activeTab);
      window.history.replaceState({}, "", url.toString());
    }
  }, [activeTab]);

  const openApiModal = () => {
    setByokDraft(userApiKey);
    setByokSaved(false);
    setApiModalOpen(true);
  };

  const handleSaveByok = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserApiKey(byokDraft);
    setByokSaved(true);
    setTimeout(() => setByokSaved(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#050608] text-[#F4F6FA]">
      {/* Zero-Overlap Single-Line Navbar (h-14, whitespace-nowrap everywhere) */}
      <header className="no-print sticky top-0 z-40 h-14 border-b border-white/[0.07] bg-[#050608]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-2 px-4">
          {/* Left: Back arrow + minimal PinWise mark (wordmark hides below md:) */}
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            <Link
              href="/"
              className="btn-icon h-8 w-8 shrink-0"
              aria-label="Back to Home"
              title="Back to Home"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.6} />
            </Link>

            <Link
              href="/"
              className="flex items-center gap-2 whitespace-nowrap"
              aria-label="PinWise Home"
            >
              <BrandLogo size={20} showWordmark={false} className="text-[#F4F6FA]" />
              <span className="font-display hidden text-[15.5px] font-semibold tracking-[-0.035em] text-[#F4F6FA] md:inline">
                PinWise
              </span>
            </Link>
          </div>

          {/* Center: Sliding Machined Active Pill Switcher (Build | 3D Bench | Live Help | Report) */}
          <div
            ref={navRef}
            role="tablist"
            aria-label="PinWise Studio workspaces"
            className="relative flex items-center rounded-lg border border-white/[0.08] bg-[#0B0D12] p-1 whitespace-nowrap"
          >
            {pillStyle.ready && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 rounded-md border border-white/[0.12] border-t-white/[0.22] bg-[#151923] transition-all duration-300 ease-out"
                style={{
                  left: pillStyle.left,
                  width: pillStyle.width,
                }}
              />
            )}

            {STUDIO_TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    btnRefs.current[t.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(t.id)}
                  className={`relative z-10 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors sm:px-3.5 sm:text-[13px] ${
                    active
                      ? "text-[#F4F6FA]"
                      : "text-[#8D95A5] hover:text-[#F4F6FA]"
                  }`}
                >
                  <TabIsoIcon tab={t.id} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Right: Minimal Calc & API icon controls */}
          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
            <button
              type="button"
              onClick={() => setLabCalcOpen(true)}
              className="btn-ghost h-8 px-2 text-[12.5px] whitespace-nowrap sm:px-2.5"
              title="Circuit Calculators"
              aria-label="Circuit Calculators"
            >
              <Calculator className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              <span className="hidden lg:inline">Calc</span>
            </button>

            <button
              type="button"
              onClick={openApiModal}
              className="btn-ghost h-8 px-2 text-[12.5px] whitespace-nowrap sm:px-2.5"
              title="API Key Settings"
              aria-label="API Key Settings"
            >
              <KeyRound className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              <span className="hidden lg:inline">API</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Content (Strictly One Active WebGL Context at a Time) */}
      <main>
        {activeTab === "build" && <PreBuildArchitect />}
        {activeTab === "bench3d" && (
          <Bench3DTab isActive={activeTab === "bench3d"} />
        )}
        {activeTab === "live" && <LiveBenchCopilot />}
        {activeTab === "report" && <InstructorSignOff />}
      </main>

      {/* LAB CALC MODAL */}
      {labCalcOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Circuit Calculators"
          onClick={() => setLabCalcOpen(false)}
        >
          <div
            className="machined max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-[#0B0D12]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-[#F4F6FA]">
                  Circuit Calculators
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#8D95A5]">
                  Quick voltage divider, LED resistor, and battery life math
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLabCalcOpen(false)}
                className="btn-icon"
                aria-label="Close Calculators"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>
            <div className="p-5">
              <LabTools />
            </div>
          </div>
        </div>
      )}

      {/* API / BYOK MODAL */}
      {apiModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="API Settings"
          onClick={() => setApiModalOpen(false)}
        >
          <div
            className="machined w-full max-w-md bg-[#0B0D12]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-[#F4F6FA]">
                  API Settings
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#8D95A5]">
                  Fast automatic failover and optional personal key
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApiModalOpen(false)}
                className="btn-icon"
                aria-label="Close API Settings"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.07] bg-[#080A0F] text-[12.5px]">
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[#8D95A5]">Server Key</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#F4F6FA]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        apiStatus?.configured ? "bg-emerald-300/90" : "bg-white/60"
                      }`}
                    />
                    {apiStatus?.configured
                      ? `${apiStatus.keyCount} active`
                      : "Not configured"}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[#8D95A5]">Fast Primary</span>
                  <span className="font-mono text-[12px] text-[#F4F6FA]">
                    {apiStatus?.architectModel || "gemini-3.5-flash-lite"}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[#8D95A5]">Backup Model</span>
                  <span className="font-mono text-[12px] text-[#C4D5F2]">
                    {apiStatus?.fallbackModel || "gemini-3.8-flash"}
                  </span>
                </div>
              </div>

              <form onSubmit={handleSaveByok} className="space-y-3">
                <div>
                  <label
                    htmlFor="byok-key"
                    className="mb-1.5 block text-[12px] font-medium text-[#8D95A5]"
                  >
                    Personal Google AI Studio Key (Optional)
                  </label>
                  <input
                    id="byok-key"
                    type="password"
                    value={byokDraft}
                    onChange={(e) => setByokDraft(e.target.value)}
                    placeholder="Paste your free key here..."
                    autoComplete="off"
                    className="input-field h-9 w-full px-3 font-mono text-[12px]"
                  />
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#525A6B]">
                    Saved only in your browser and sent via{" "}
                    <code className="font-mono text-[#8D95A5]">
                      x-user-gemini-key
                    </code>
                    . Sample builds, 3D wiring, board switching, and calculators
                    always work locally.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {userApiKey ? (
                    <button
                      type="button"
                      onClick={() => {
                        setByokDraft("");
                        updateUserApiKey("");
                      }}
                      className="btn-ghost h-8 px-2.5 text-[12px] text-rose-300"
                    >
                      Clear Key
                    </button>
                  ) : (
                    <span />
                  )}

                  <button type="submit" className="btn-primary h-9 px-4 text-[12.5px]">
                    {byokSaved ? (
                      <>
                        <Check className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Saved
                      </>
                    ) : (
                      "Save Key"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function StudioShell() {
  const searchParams = useSearchParams();
  const initialTab = parseTabParam(searchParams.get("tab"));

  return (
    <WorkbenchProvider initialTab={initialTab}>
      <StudioInner />
    </WorkbenchProvider>
  );
}
