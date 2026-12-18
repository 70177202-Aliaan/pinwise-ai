"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertOctagon,
  ArrowLeft,
  Cable,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Layers,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  Power,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import {
  getLibraryPart,
  LIBRARY_PARTS,
  PART_CATEGORIES,
} from "@/lib/hardware-engine";
import { useWorkbench } from "@/lib/workbench-context";
import type { ComponentModelId, PartCategory } from "@/lib/types";

const Bench3DCanvas = dynamic(
  () =>
    import("./bench-3d-canvas").then((mod) => ({
      default: mod.Bench3DCanvas,
    })),
  { ssr: false }
);

export function Bench3DTab({ isActive }: { isActive: boolean }) {
  const {
    blueprint,
    bench3DMode,
    setBench3DMode,
    soloInspectPart,
    setSoloInspectPart,
    guidedStep,
    setGuidedStep,
    guidedPlaying,
    setGuidedPlaying,
    placedComponents,
    addComponentToBench,
    removeComponentFromBench,
    userWires,
    addUserWire,
    undoUserWire,
    clearUserWires,
    latestWireWarning,
    dismissWireWarning,
    powerState,
    powerTripReason,
    toggleVirtualPower,
    resolvedHazardIds,
    toggleHazardResolved,
    applyTopSafetyFix,
    completedStepIds,
    toggleStepCompleted,
    safetyScorePct,
    unresolvedCriticalCount,
  } = useWorkbench();

  const [drawerOpen, setDrawerOpen] = useState(true);
  const [drawerTab, setDrawerTab] = useState<"library" | "inspector">("library");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"All" | PartCategory>("All");
  const [selectedLibraryId, setSelectedLibraryId] = useState<ComponentModelId>("esp32");
  const [resetCameraNonce, setResetCameraNonce] = useState(0);

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LIBRARY_PARTS.filter((p) => {
      if (categoryFilter !== "All" && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.shortName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.keyPins.some((pin) => pin.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, categoryFilter]);

  const selectedPartSpec = getLibraryPart(selectedLibraryId);
  const soloSpec = soloInspectPart ? getLibraryPart(soloInspectPart) : null;

  const sortedConnections = useMemo(
    () =>
      blueprint.wiring_svg_connections
        .slice()
        .sort((a, b) => a.stepOrder - b.stepOrder),
    [blueprint.wiring_svg_connections]
  );
  const maxSteps = Math.max(1, sortedConnections.length);
  const activeStepConn =
    guidedStep > 0 ? sortedConnections[Math.min(guidedStep, sortedConnections.length) - 1] : null;

  const powerDotColor =
    powerState === "energized"
      ? "#10B981"
      : powerState === "tripped"
        ? "#EF4444"
        : "#64748B";

  return (
    <div className="flex h-[calc(100vh-48px)] w-full overflow-hidden bg-[#07080A]">
      {/* LEFT / MAIN: Unobstructed Full-Height 3D Studio Canvas */}
      <div className="relative flex-1 min-w-0 h-full">
        <Bench3DCanvas
          active={isActive}
          mode={bench3DMode}
          soloInspectPart={soloInspectPart}
          placedComponents={placedComponents}
          guidedConnections={sortedConnections}
          guidedStep={guidedStep}
          userWires={userWires}
          powerState={powerState}
          resetCameraNonce={resetCameraNonce}
          onCreateWire={(a, pa, b, pb) => {
            addUserWire(a, pa, b, pb);
          }}
        />

        {/* Solo 3D Inspection Return Banner */}
        {soloSpec && (
          <div className="absolute left-4 top-4 z-20 flex items-center gap-3 rounded-md border border-white/[0.12] bg-[#0E1015]/90 px-3.5 py-2 backdrop-blur-md">
            <div>
              <span className="label-mono block text-[10px] text-[#00D4FF]">
                Solo 3D Inspection
              </span>
              <span className="text-[13px] font-medium text-[#F4F6F9]">
                {soloSpec.name}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSoloInspectPart(null)}
              className="btn-secondary h-8 px-2.5 text-[12px]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Bench
            </button>
          </div>
        )}

        {/* Drawer Toggle Button (Top-Right of Canvas) */}
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="btn-secondary absolute right-4 top-4 z-20 h-8 bg-[#0E1015]/90 px-2.5 text-[12px] backdrop-blur-md"
          aria-label={drawerOpen ? "Collapse right drawer" : "Expand right drawer"}
        >
          {drawerOpen ? (
            <>
              <PanelRightClose className="h-3.5 w-3.5" />
              Hide Drawer
            </>
          ) : (
            <>
              <PanelRightOpen className="h-3.5 w-3.5" />
              32-Part Library &amp; Inspector
            </>
          )}
        </button>

        {/* Single Sleek Alert Strip when Click-to-Wire Hazard or Power Trip Triggers */}
        {!soloSpec && (latestWireWarning || (powerState === "tripped" && powerTripReason)) && (
          <div className="absolute left-1/2 top-4 z-20 flex w-[min(560px,calc(100%-32px))] -translate-x-1/2 items-start justify-between gap-3 rounded-md border border-[#EF4444]/40 bg-[#0E1015]/95 px-4 py-3 backdrop-blur-md">
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" strokeWidth={1.7} />
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-[#F4F6F9]">
                  {latestWireWarning
                    ? latestWireWarning.title
                    : "Magic Smoke Gatekeeper Tripped"}
                </p>
                <p className="mt-0.5 text-[12px] text-[#A3ABB8]">
                  {latestWireWarning ? latestWireWarning.fix : powerTripReason}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={applyTopSafetyFix}
                className="btn-primary h-7 px-2.5 text-[11.5px]"
              >
                Apply Fix
              </button>
              {latestWireWarning && (
                <button
                  type="button"
                  onClick={dismissWireWarning}
                  className="btn-icon h-7 w-7"
                  aria-label="Dismiss warning"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Bottom-Center Guided Step Bar + Floating Toolbar */}
        {!soloSpec && (
          <div className="absolute bottom-5 left-1/2 z-20 flex max-w-[calc(100%-24px)] -translate-x-1/2 flex-col items-center gap-2">
            {/* Compact Guided Steps inline bar (only in Guided Steps mode) */}
            {bench3DMode === "guided" && (
              <div className="flex flex-wrap items-center gap-3 rounded-md border border-white/[0.1] bg-[#0E1015]/92 px-3 py-1.5 backdrop-blur-md">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setGuidedPlaying(false);
                      setGuidedStep((s) => Math.max(0, s - 1));
                    }}
                    className="btn-icon h-7 w-7"
                    aria-label="Previous wiring step"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!guidedPlaying && guidedStep >= maxSteps) {
                        setGuidedStep(0);
                      }
                      setGuidedPlaying((p) => !p);
                    }}
                    className="btn-icon h-7 w-7"
                    aria-label={guidedPlaying ? "Pause guided build" : "Play guided build"}
                  >
                    {guidedPlaying ? (
                      <Pause className="h-3.5 w-3.5 text-[#00D4FF]" />
                    ) : (
                      <Play className="h-3.5 w-3.5 text-[#00D4FF]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGuidedPlaying(false);
                      setGuidedStep((s) => Math.min(maxSteps, s + 1));
                    }}
                    className="btn-icon h-7 w-7"
                    aria-label="Next wiring step"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="font-mono text-[11px] text-[#00D4FF] tabular">
                  Step {Math.min(guidedStep, maxSteps)}/{maxSteps}
                </span>
                <span className="max-w-[300px] truncate text-[12px] text-[#E2E8F0]">
                  {activeStepConn
                    ? `${activeStepConn.fromComponent.toUpperCase()}.${activeStepConn.fromPin} → ${activeStepConn.toComponent.toUpperCase()}.${activeStepConn.toPin} · ${activeStepConn.note}`
                    : "Click Next or Play to step through each wire."}
                </span>
              </div>
            )}

            {/* Slim Floating Bottom-Center Toolbar */}
            <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-md border border-white/[0.1] bg-[#0E1015]/92 p-1.5 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setBench3DMode("orbit")}
                className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded px-2.5 text-[12px] font-medium transition-colors ${
                  bench3DMode === "orbit"
                    ? "bg-[#F4F6F9] text-[#07080A]"
                    : "text-[#868E9C] hover:bg-white/[0.06] hover:text-[#F4F6F9]"
                }`}
              >
                <Compass className="h-3.5 w-3.5" strokeWidth={1.8} />
                Orbit
              </button>

              <button
                type="button"
                onClick={() => setBench3DMode("guided")}
                className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded px-2.5 text-[12px] font-medium transition-colors ${
                  bench3DMode === "guided"
                    ? "bg-[#F4F6F9] text-[#07080A]"
                    : "text-[#868E9C] hover:bg-white/[0.06] hover:text-[#F4F6F9]"
                }`}
              >
                <Layers className="h-3.5 w-3.5" strokeWidth={1.8} />
                Guided Steps
              </button>

              <button
                type="button"
                onClick={() => setBench3DMode("wire")}
                className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded px-2.5 text-[12px] font-medium transition-colors ${
                  bench3DMode === "wire"
                    ? "bg-[#F4F6F9] text-[#07080A]"
                    : "text-[#868E9C] hover:bg-white/[0.06] hover:text-[#F4F6F9]"
                }`}
              >
                <Cable className="h-3.5 w-3.5" strokeWidth={1.8} />
                Click-to-Wire
              </button>

              <div className="mx-0.5 h-5 w-px shrink-0 bg-white/[0.1]" />

              <button
                type="button"
                onClick={toggleVirtualPower}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded border border-white/[0.1] bg-[#151821] px-2.5 text-[12px] font-medium text-[#F4F6F9] transition-colors hover:border-white/[0.2]"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: powerDotColor }}
                />
                <Power className="h-3.5 w-3.5" strokeWidth={1.8} />
                {powerState === "energized" ? "Power ON" : "Power OFF"}
              </button>

              <button
                type="button"
                onClick={() => setResetCameraNonce((n) => n + 1)}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded px-2 text-[12px] text-[#868E9C] transition-colors hover:bg-white/[0.06] hover:text-[#F4F6F9]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
                Reset Camera
              </button>

              <button
                type="button"
                onClick={undoUserWire}
                disabled={userWires.length === 0}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded px-2 text-[12px] text-[#868E9C] transition-colors hover:bg-white/[0.06] hover:text-[#F4F6F9] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                Undo Wire
              </button>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT COLLAPSIBLE DRAWER (320px docked cleanly — zero canvas overlap) */}
      {drawerOpen && (
        <aside className="flex h-full w-[320px] shrink-0 flex-col border-l border-white/[0.08] bg-[#0E1015]">
          {/* Drawer Sub-Tabs */}
          <div className="grid grid-cols-2 border-b border-white/[0.08] bg-[#090A0D]">
            <button
              type="button"
              onClick={() => setDrawerTab("library")}
              className={`cursor-pointer border-b-2 py-2.5 text-[12px] font-medium transition-colors ${
                drawerTab === "library"
                  ? "border-[#00D4FF] text-[#F4F6F9]"
                  : "border-transparent text-[#868E9C] hover:text-[#F4F6F9]"
              }`}
            >
              32-Part Library
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab("inspector")}
              className={`cursor-pointer border-b-2 py-2.5 text-[12px] font-medium transition-colors ${
                drawerTab === "inspector"
                  ? "border-[#00D4FF] text-[#F4F6F9]"
                  : "border-transparent text-[#868E9C] hover:text-[#F4F6F9]"
              }`}
            >
              Inspector
              {unresolvedCriticalCount > 0 && (
                <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#EF4444] align-middle" />
              )}
            </button>
          </div>

          {/* DRAWER TAB 1: 32-PART LIBRARY */}
          {drawerTab === "library" && (
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Search + 5 Category Filter Pills */}
              <div className="space-y-2.5 border-b border-white/[0.08] p-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search 32 parts or pins..."
                    className="input-clean h-8 w-full pl-8 pr-3 text-[12px]"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {(["All", ...PART_CATEGORIES] as const).map((cat) => {
                    const active = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`cursor-pointer rounded border px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                          active
                            ? "border-[#00D4FF]/50 bg-[#151821] text-[#00D4FF]"
                            : "border-white/[0.07] text-[#868E9C] hover:text-[#F4F6F9]"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable Part List */}
              <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-white/[0.05]">
                {filteredParts.map((part) => {
                  const isSelected = selectedLibraryId === part.id;
                  const onBench = placedComponents.includes(part.id);
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => setSelectedLibraryId(part.id)}
                      className={`w-full cursor-pointer px-3 py-2.5 text-left transition-colors ${
                        isSelected
                          ? "bg-[#151821]"
                          : "hover:bg-white/[0.02]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12.5px] font-medium text-[#F4F6F9]">
                          {part.name}
                        </span>
                        {onBench && (
                          <span className="font-mono text-[9.5px] text-[#10B981]">
                            BENCH
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between font-mono text-[10.5px] text-[#868E9C]">
                        <span>{part.category}</span>
                        <span className="tabular">{part.typicalCurrentMa} mA</span>
                      </div>
                    </button>
                  );
                })}
                {filteredParts.length === 0 && (
                  <p className="p-4 text-center text-[12px] text-[#868E9C]">
                    No matching parts found.
                  </p>
                )}
              </div>

              {/* Selected Part Datasheet + Solo 3D / Add to Bench Actions */}
              <div className="border-t border-white/[0.08] bg-[#090A0D] p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#00D4FF]">
                      {selectedPartSpec.category}
                    </span>
                    <h3 className="text-[13.5px] font-semibold text-[#F4F6F9]">
                      {selectedPartSpec.name}
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-[#868E9C] tabular">
                    {selectedPartSpec.typicalCurrentMa} mA
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="rounded border border-white/[0.06] bg-[#0E1015] px-2 py-1.5">
                    <span className="block font-mono text-[9.5px] text-[#64748B]">
                      SUPPLY
                    </span>
                    <span className="text-[#F4F6F9]">
                      {selectedPartSpec.operatingVoltage}
                    </span>
                  </div>
                  <div className="rounded border border-white/[0.06] bg-[#0E1015] px-2 py-1.5">
                    <span className="block font-mono text-[9.5px] text-[#64748B]">
                      LOGIC
                    </span>
                    <span className="text-[#F4F6F9]">
                      {selectedPartSpec.logicLevel}
                    </span>
                  </div>
                </div>

                <div className="rounded border border-[#EF4444]/25 bg-[#EF4444]/[0.05] px-2.5 py-2 text-[11px] leading-relaxed text-[#E2E8F0]">
                  <span className="mr-1 font-mono text-[10px] font-semibold uppercase text-[#EF4444]">
                    Don&apos;t Fry It:
                  </span>
                  {selectedPartSpec.dontFryRule}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSoloInspectPart(
                        soloInspectPart === selectedPartSpec.id
                          ? null
                          : selectedPartSpec.id
                      )
                    }
                    className="btn-secondary h-8 px-2 text-[11.5px]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {soloInspectPart === selectedPartSpec.id
                      ? "Exit Solo"
                      : "Inspect Solo"}
                  </button>

                  {placedComponents.includes(selectedPartSpec.id) ? (
                    <button
                      type="button"
                      onClick={() => removeComponentFromBench(selectedPartSpec.id)}
                      disabled={placedComponents.length <= 1}
                      className="btn-secondary h-8 px-2 text-[11.5px] text-[#EF4444]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addComponentToBench(selectedPartSpec.id)}
                      className="btn-primary h-8 px-2 text-[11.5px]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add to Bench
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* DRAWER TAB 2: INSPECTOR */}
          {drawerTab === "inspector" && (
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3.5">
              {/* Live Safety Score */}
              <div className="rounded-md border border-white/[0.08] bg-[#090A0D] p-3">
                <div className="flex items-center justify-between">
                  <span className="label-mono">Live Safety Score</span>
                  <span className="font-mono text-[16px] font-semibold text-[#F4F6F9] tabular">
                    {safetyScorePct}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${safetyScorePct}%`,
                      backgroundColor:
                        unresolvedCriticalCount > 0
                          ? "#EF4444"
                          : safetyScorePct >= 80
                            ? "#10B981"
                            : "#F59E0B",
                    }}
                  />
                </div>
                {unresolvedCriticalCount > 0 && (
                  <button
                    type="button"
                    onClick={applyTopSafetyFix}
                    className="btn-primary mt-3 h-8 w-full text-[12px]"
                  >
                    Apply Fix ({unresolvedCriticalCount} Critical)
                  </button>
                )}
              </div>

              {/* Active Hazards */}
              <div>
                <span className="label-mono mb-2 block">Active Hazards</span>
                <div className="space-y-2">
                  {blueprint.hazards.map((h) => {
                    const resolved = resolvedHazardIds.includes(h.id);
                    return (
                      <div
                        key={h.id}
                        className="rounded-md border border-white/[0.07] bg-[#090A0D] p-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#868E9C]">
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{
                                  backgroundColor: resolved
                                    ? "#10B981"
                                    : h.severity === "critical"
                                      ? "#EF4444"
                                      : "#F59E0B",
                                }}
                              />
                              {resolved ? "Fixed" : h.severity}
                            </span>
                            <p
                              className={`mt-0.5 text-[12px] font-medium ${
                                resolved
                                  ? "text-[#868E9C] line-through"
                                  : "text-[#F4F6F9]"
                              }`}
                            >
                              {h.title}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleHazardResolved(h.id)}
                            className="btn-secondary h-7 shrink-0 px-2 text-[10.5px]"
                          >
                            {resolved ? "Undo" : "Apply Fix"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Click-to-Wire User Wires */}
              {userWires.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="label-mono">
                      User Wires ({userWires.length})
                    </span>
                    <button
                      type="button"
                      onClick={clearUserWires}
                      className="cursor-pointer font-mono text-[10.5px] text-[#868E9C] hover:text-[#EF4444]"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {userWires.map((w) => (
                      <div
                        key={w.id}
                        className="rounded border border-white/[0.07] bg-[#090A0D] px-2.5 py-1.5 font-mono text-[10.5px]"
                      >
                        <div className="flex items-center gap-1.5 text-[#F4F6F9]">
                          <span
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{
                              backgroundColor: w.hazard ? "#EF4444" : "#10B981",
                            }}
                          />
                          <span className="truncate">
                            {w.fromPinLabel} → {w.toPinLabel}
                          </span>
                        </div>
                        {w.hazard && (
                          <p className="mt-0.5 text-[10px] text-[#EF4444]">
                            {w.hazard.title}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bring-Up Checklist */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="label-mono">Bring-Up Checklist</span>
                  <span className="font-mono text-[10.5px] text-[#868E9C] tabular">
                    {completedStepIds.length}/{blueprint.bringup_checklist.length}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {blueprint.bringup_checklist
                    .slice()
                    .sort((a, b) => a.order - b.order)
                    .map((step) => {
                      const done = completedStepIds.includes(step.id);
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => toggleStepCompleted(step.id)}
                          className="flex w-full cursor-pointer items-start gap-2 rounded border border-white/[0.07] bg-[#090A0D] p-2.5 text-left hover:border-white/[0.15]"
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              done ? "text-[#10B981]" : "text-[#475569]"
                            }`}
                          />
                          <span
                            className={`text-[12px] leading-snug ${
                              done
                                ? "text-[#868E9C] line-through"
                                : "text-[#F4F6F9]"
                            }`}
                          >
                            {step.title}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
