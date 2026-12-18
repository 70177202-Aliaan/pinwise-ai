"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calculator,
  Check,
  KeyRound,
  X,
} from "lucide-react";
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

  // Fetch API status once on mount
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

  // Escape closes modals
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

  // Keep URL ?tab= synced whenever activeTab changes from any trigger
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("tab") !== activeTab) {
      url.searchParams.set("tab", activeTab);
      window.history.replaceState({}, "", url.toString());
    }
  }, [activeTab]);

  const handleSelectTab = (tab: StudioTab) => {
    setActiveTab(tab);
  };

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
      ? "#EF4444"
      : safetyScorePct >= 80
        ? "#10B981"
        : "#F59E0B";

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
    <div className="min-h-screen bg-[#07080A] text-[#F4F6F9]">
      {/* Single Slim Top Header (h-12) */}
      <header className="no-print sticky top-0 z-40 h-12 border-b border-white/[0.08] bg-[#090A0D]">
        <div className="flex h-full items-center justify-between gap-3 px-4">
          {/* Left: Back to / + PinWise mark + Compact Project Switcher */}
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-[#868E9C] transition-colors hover:bg-white/[0.06] hover:text-[#F4F6F9]"
              aria-label="Back to landing page"
              title="Back to Home"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
            </Link>

            <Link href="/" className="hidden items-center sm:flex">
              <BrandLogo
                size={20}
                className="text-[#F4F6F9]"
                wordmarkClassName="text-[14px] font-semibold tracking-[-0.02em] text-[#F4F6F9]"
              />
            </Link>

            <span className="hidden text-white/15 sm:inline">/</span>

            <select
              aria-label="Active project switcher"
              value={currentSelectValue}
              onChange={(e) => handleProjectSelect(e.target.value)}
              className="input-clean h-7 max-w-[180px] truncate px-2 text-[12px] sm:max-w-[230px]"
            >
              <optgroup label="Zero-API Presets" className="bg-[#0E1015]">
                {DEMO_PRESETS.map((p) => (
                  <option
                    key={p.id}
                    value={`preset:${p.id}`}
                    className="bg-[#0E1015]"
                  >
                    {p.shortTag} · {p.mcu}
                  </option>
                ))}
              </optgroup>
              {cachedProjects.length > 0 && (
                <optgroup label="Cached Custom Projects" className="bg-[#0E1015]">
                  {cachedProjects.map((entry) => (
                    <option
                      key={entry.key}
                      value={`cache:${entry.key}`}
                      className="bg-[#0E1015]"
                    >
                      {entry.blueprint.project_title}
                    </option>
                  ))}
                </optgroup>
              )}
              {currentSelectValue === "custom" && (
                <option value="custom" className="bg-[#0E1015]">
                  {blueprint.project_title}
                </option>
              )}
            </select>
          </div>

          {/* Center: Exactly 4 clean underline tabs */}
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
                  onClick={() => handleSelectTab(t.id)}
                  className={`relative flex h-full cursor-pointer items-center px-3 text-[12.5px] font-medium transition-colors ${
                    active
                      ? "text-[#F4F6F9]"
                      : "text-[#868E9C] hover:text-[#F4F6F9]"
                  }`}
                >
                  {t.label}
                  {active && (
                    <span className="absolute inset-x-2 bottom-0 h-[2px] bg-[#00D4FF]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Lab Calc + API + Tiny Live Safety LED */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setLabCalcOpen(true)}
              className="btn-secondary h-7 px-2.5 text-[11.5px]"
            >
              <Calculator className="h-3.5 w-3.5 text-[#868E9C]" strokeWidth={1.7} />
              <span className="hidden md:inline">Lab Calc</span>
            </button>

            <button
              type="button"
              onClick={openApiModal}
              className="btn-secondary h-7 px-2.5 text-[11.5px]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#868E9C]" strokeWidth={1.7} />
              <span className="hidden md:inline">API</span>
            </button>

            <div
              className="hidden items-center gap-1.5 rounded border border-white/[0.08] bg-[#0E1015] px-2.5 py-1 font-mono text-[11px] text-[#F4F6F9] sm:inline-flex tabular"
              title="Live pre-power circuit safety score"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: ledColor }}
              />
              {safetyScorePct}% Safe
            </div>
          </div>
        </div>
      </header>

      {/* Main Studio Content */}
      <main>
        {activeTab === "architect" && <PreBuildArchitect />}
        {activeTab === "bench3d" && <Bench3DTab isActive={activeTab === "bench3d"} />}
        {activeTab === "live" && <LiveBenchCopilot />}
        {activeTab === "signoff" && <InstructorSignOff />}
      </main>

      {/* LAB CALC MODAL */}
      {labCalcOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Lab Calculators"
          onClick={() => setLabCalcOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-lg border border-white/[0.12] bg-[#090A0D]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
              <div>
                <span className="label-mono">Deterministic · 0 API Calls</span>
                <h2 className="text-[15px] font-semibold text-[#F4F6F9]">
                  Lab Calculators
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLabCalcOpen(false)}
                className="btn-icon h-8 w-8"
                aria-label="Close Lab Calculators"
              >
                <X className="h-4 w-4" />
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
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="API Settings"
          onClick={() => setApiModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border border-white/[0.12] bg-[#090A0D]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
              <div>
                <span className="label-mono">Free-Tier &amp; BYOK</span>
                <h2 className="text-[15px] font-semibold text-[#F4F6F9]">
                  Gemini API Configuration
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setApiModalOpen(false)}
                className="btn-icon h-8 w-8"
                aria-label="Close API Settings"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="panel-inset space-y-1.5 p-3.5 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#868E9C]">Server Env Keys</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[#F4F6F9]">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: apiStatus?.configured
                          ? "#10B981"
                          : "#F59E0B",
                      }}
                    />
                    {apiStatus?.configured
                      ? `${apiStatus.keyCount} active`
                      : "Not configured"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#868E9C]">Primary Model</span>
                  <span className="font-mono text-[#00D4FF]">
                    {apiStatus?.architectModel || "gemini-2.5-flash"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#868E9C]">Auto-Fallback (429)</span>
                  <span className="font-mono text-[#F4F6F9]">
                    {apiStatus?.fallbackModel || "gemini-2.5-flash-lite"}
                  </span>
                </div>
              </div>

              <form onSubmit={handleSaveByok} className="space-y-3">
                <div>
                  <label htmlFor="byok-key" className="label-mono mb-1.5 block">
                    Optional Personal Key (Stored in Browser Only)
                  </label>
                  <input
                    id="byok-key"
                    type="password"
                    value={byokDraft}
                    onChange={(e) => setByokDraft(e.target.value)}
                    placeholder="Paste optional Google AI Studio key..."
                    autoComplete="off"
                    className="input-clean h-9 w-full px-3 font-mono text-[12px]"
                  />
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#868E9C]">
                    Sent only via <code className="font-mono text-[#F4F6F9]">x-user-gemini-key</code>{" "}
                    on custom Architect or Live Bench calls. All 5 presets, 3D
                    wiring, calculators, and Viva work with 0 API calls.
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
                      className="btn-secondary h-8 px-3 text-[12px] text-[#EF4444]"
                    >
                      Clear Saved Key
                    </button>
                  ) : (
                    <span />
                  )}

                  <button type="submit" className="btn-primary h-8 px-3.5 text-[12px]">
                    {byokSaved ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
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
