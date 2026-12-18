"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Calculator, Check, KeyRound, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { PreBuildArchitect } from "@/components/workbench/pre-build-architect";
import { LiveBenchCopilot } from "@/components/workbench/live-bench-copilot";
import { InstructorSignOff } from "@/components/workbench/instructor-signoff";
import { LabTools } from "@/components/tools/lab-tools";
import { Bench3DTab } from "./bench-3d-tab";
import { DEMO_PRESETS } from "@/lib/presets";
import { useWorkbench, WorkbenchProvider } from "@/lib/workbench-context";
import type { ApiStatus, StudioTab } from "@/lib/types";

const STUDIO_TABS: { id: StudioTab; label: string }[] = [
  { id: "architect", label: "Architect" },
  { id: "bench3d", label: "3D Bench" },
  { id: "live", label: "Live Bench" },
  { id: "signoff", label: "Sign-Off" },
];

function parseTabParam(raw: string | null): StudioTab {
  if (raw === "bench3d" || raw === "3d" || raw === "vault") return "bench3d";
  if (raw === "live" || raw === "bench") return "live";
  if (raw === "signoff" || raw === "instructor") return "signoff";
  return "architect";
}

function StudioInner() {
  const {
    activeTab,
    setActiveTab,
    activePresetId,
    cachedProjects,
    loadPreset,
    loadCachedProject,
    blueprint,
    labCalcOpen,
    setLabCalcOpen,
    apiModalOpen,
    setApiModalOpen,
    apiStatus,
    setApiStatus,
    userApiKey,
    updateUserApiKey,
    safetyScorePct,
    unresolvedCriticalCount,
  } = useWorkbench();

  const [byokDraft, setByokDraft] = useState("");
  const [byokSaved, setByokSaved] = useState(false);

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

  const handleProjectSelect = (value: string) => {
    if (value.startsWith("preset:")) {
      loadPreset(value.slice("preset:".length));
      return;
    }
    if (value.startsWith("cache:")) {
      const key = value.slice("cache:".length);
      const found = cachedProjects.find((c) => c.key === key);
      if (found) loadCachedProject(found);
    }
  };

  const currentSelectValue = activePresetId
    ? `preset:${activePresetId}`
    : (() => {
        const match = cachedProjects.find(
          (c) => c.blueprint.project_title === blueprint.project_title
        );
        return match ? `cache:${match.key}` : "custom";
      })();

  const ledColor =
    unresolvedCriticalCount > 0
      ? "#E5534B"
      : safetyScorePct >= 80
        ? "#34D399"
        : "#E2A15F";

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
    <div className="min-h-screen bg-[#060709] text-[#F5F6F8]">
      {/* Single Precision Top Bar (h-12) */}
      <header className="no-print sticky top-0 z-40 h-12 border-b border-white/[0.07] bg-[#060709]">
        <div className="flex h-full items-center justify-between gap-3 px-4">
          {/* Left: Back to / + PinWise + Borderless Project Switcher */}
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#8E95A2] transition-colors hover:bg-white/[0.05] hover:text-[#F5F6F8]"
              aria-label="Back to landing page"
              title="Back to Home"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            </Link>

            <Link href="/" className="hidden items-center sm:flex">
              <BrandLogo
                size={19}
                className="text-[#F5F6F8]"
                wordmarkClassName="font-display text-[14.5px] font-semibold tracking-[-0.03em] text-[#F5F6F8]"
              />
            </Link>

            <span className="hidden text-white/[0.12] sm:inline">/</span>

            <select
              aria-label="Active project switcher"
              value={currentSelectValue}
              onChange={(e) => handleProjectSelect(e.target.value)}
              className="h-7 max-w-[175px] cursor-pointer truncate rounded-md border border-transparent bg-transparent px-1.5 text-[12.5px] font-medium text-[#8E95A2] transition-colors hover:bg-white/[0.04] hover:text-[#F5F6F8] focus:border-white/[0.14] focus:bg-[#0C0E12] focus:text-[#F5F6F8] focus:outline-none sm:max-w-[230px]"
            >
              <optgroup label="Reference Presets" className="bg-[#0C0E12]">
                {DEMO_PRESETS.map((p) => (
                  <option
                    key={p.id}
                    value={`preset:${p.id}`}
                    className="bg-[#0C0E12] text-[#F5F6F8]"
                  >
                    {p.shortTag} · {p.mcu}
                  </option>
                ))}
              </optgroup>
              {cachedProjects.length > 0 && (
                <optgroup label="Saved Blueprints" className="bg-[#0C0E12]">
                  {cachedProjects.map((entry) => (
                    <option
                      key={entry.key}
                      value={`cache:${entry.key}`}
                      className="bg-[#0C0E12] text-[#F5F6F8]"
                    >
                      {entry.blueprint.project_title}
                    </option>
                  ))}
                </optgroup>
              )}
              {currentSelectValue === "custom" && (
                <option value="custom" className="bg-[#0C0E12] text-[#F5F6F8]">
                  {blueprint.project_title}
                </option>
              )}
            </select>
          </div>

          {/* Center: 4 Clean Tabs with Razor-Thin 1.5px White Active Bar */}
          <nav
            role="tablist"
            aria-label="PinWise Studio workspaces"
            className="flex h-full items-center gap-1"
          >
            {STUDIO_TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(t.id)}
                  className={`relative flex h-full cursor-pointer items-center px-3 text-[12.5px] font-medium transition-colors ${
                    active
                      ? "text-[#F5F6F8]"
                      : "text-[#8E95A2] hover:text-[#F5F6F8]"
                  }`}
                >
                  {t.label}
                  {active && (
                    <span className="absolute inset-x-2 bottom-0 h-[1.5px] bg-[#F5F6F8]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Quiet Lab Calc + API + 1-Line Live Safety Dot */}
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setLabCalcOpen(true)}
              className="btn-ghost h-8 px-2.5 text-[12px]"
            >
              <Calculator className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="hidden md:inline">Lab Calc</span>
            </button>

            <button
              type="button"
              onClick={openApiModal}
              className="btn-ghost h-8 px-2.5 text-[12px]"
            >
              <KeyRound className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="hidden md:inline">API</span>
            </button>

            <div
              className="hidden items-center gap-1.5 pl-2 font-mono text-[11.5px] text-[#F5F6F8] sm:inline-flex tabular"
              title="Pre-power circuit safety score"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: ledColor }}
              />
              {safetyScorePct}%
            </div>
          </div>
        </div>
      </header>

      {/* Main Studio Content (Only One WebGL Context Active at a Time) */}
      <main>
        {activeTab === "architect" && <PreBuildArchitect />}
        {activeTab === "bench3d" && (
          <Bench3DTab isActive={activeTab === "bench3d"} />
        )}
        {activeTab === "live" && <LiveBenchCopilot />}
        {activeTab === "signoff" && <InstructorSignOff />}
      </main>

      {/* LAB CALC MODAL */}
      {labCalcOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Lab Calculators"
          onClick={() => setLabCalcOpen(false)}
        >
          <div
            className="machined max-h-[90vh] w-full max-w-4xl overflow-y-auto bg-[#0C0E12]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-[#F5F6F8]">
                  Lab Calculators
                </h2>
                <p className="mt-0.5 text-[12px] text-[#8E95A2]">
                  Deterministic client-side electrical sizing tools
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLabCalcOpen(false)}
                className="btn-icon"
                aria-label="Close Lab Calculators"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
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
            className="machined w-full max-w-md bg-[#0C0E12]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-[#F5F6F8]">
                  Gemini API Configuration
                </h2>
                <p className="mt-0.5 text-[12px] text-[#8E95A2]">
                  Automatic multi-model fallback and optional personal key
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApiModalOpen(false)}
                className="btn-icon"
                aria-label="Close API Settings"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.07] bg-[#0A0C10] text-[12.5px]">
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[#8E95A2]">Server Keys</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#F5F6F8]">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: apiStatus?.configured
                          ? "#34D399"
                          : "#E2A15F",
                      }}
                    />
                    {apiStatus?.configured
                      ? `${apiStatus.keyCount} active`
                      : "Not configured"}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[#8E95A2]">Primary Model</span>
                  <span className="font-mono text-[12px] text-[#F5F6F8]">
                    {apiStatus?.architectModel || "gemini-2.5-flash"}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-[#8E95A2]">Auto-Fallback</span>
                  <span className="font-mono text-[12px] text-[#E2A15F]">
                    {apiStatus?.fallbackModel || "gemini-2.5-flash-lite"}
                  </span>
                </div>
              </div>

              <form onSubmit={handleSaveByok} className="space-y-3">
                <div>
                  <label
                    htmlFor="byok-key"
                    className="mb-1.5 block text-[12px] font-medium text-[#8E95A2]"
                  >
                    Personal Google AI Studio Key (Browser Storage Only)
                  </label>
                  <input
                    id="byok-key"
                    type="password"
                    value={byokDraft}
                    onChange={(e) => setByokDraft(e.target.value)}
                    placeholder="Optional personal API key..."
                    autoComplete="off"
                    className="input-field h-9 w-full px-3 font-mono text-[12px]"
                  />
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#525866]">
                    Passed only via{" "}
                    <code className="font-mono text-[#8E95A2]">
                      x-user-gemini-key
                    </code>{" "}
                    on custom generations. All built-in presets, 3D wiring,
                    calculators, and viva checks run locally.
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
                      className="btn-ghost h-8 px-2.5 text-[12px] text-[#E5534B]"
                    >
                      Clear Saved Key
                    </button>
                  ) : (
                    <span />
                  )}

                  <button type="submit" className="btn-primary h-8 px-3.5 text-[12.5px]">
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
