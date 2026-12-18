"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  Boxes,
  Cable,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Layers,
  ListOrdered,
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
import type { CameraViewPreset } from "./bench-3d-canvas";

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
    explodedView,
    setExplodedView,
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

  // Slide-over 32-Part Gallery CLOSED by default for a clean full-bleed 3D canvas
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"library" | "inspector">("library");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"All" | PartCategory>("All");
  const [selectedLibraryId, setSelectedLibraryId] =
    useState<ComponentModelId>("rfid_rc522");
  const [cameraView, setCameraView] = useState<CameraViewPreset>("isometric");
  const [resetCameraNonce, setResetCameraNonce] = useState(0);

  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LIBRARY_PARTS.filter((p) => {
      if (categoryFilter !== "All" && p.category !== categoryFilter)
        return false;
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
    guidedStep > 0
      ? sortedConnections[Math.min(guidedStep, sortedConnections.length) - 1]
      : null;

  const powerDotClass =
    powerState === "energized"
      ? "bg-emerald-300/90"
      : powerState === "tripped"
        ? "bg-rose-400/90"
        : "bg-[#525A6B]";

  return (
    <div className="relative h-[calc(100vh-56px)] w-full overflow-hidden bg-[#050608]">
      {/* FULL-BLEED UNOBSTRUCTED 3D WORKBENCH */}
      <Bench3DCanvas
        active={isActive}
        mode={bench3DMode}
        exploded={explodedView}
        soloInspectPart={soloInspectPart}
        placedComponents={placedComponents}
        guidedConnections={sortedConnections}
        guidedStep={guidedStep}
        userWires={userWires}
        powerState={powerState}
        cameraView={cameraView}
        resetCameraNonce={resetCameraNonce}
        onCreateWire={(a, pa, b, pb) => {
          addUserWire(a, pa, b, pb);
        }}
      />

      {/* Solo 3D Inspection Return Pill */}
      {soloSpec && (
        <div className="machined absolute top-4 left-4 z-20 flex items-center gap-3 px-3.5 py-2">
          <div>
            <span className="block text-[11px] text-[#C4D5F2]">
              Solo 3D View
            </span>
            <span className="text-[13px] font-medium text-[#F4F6FA]">
              {soloSpec.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSoloInspectPart(null)}
            className="btn-secondary h-7 px-2.5 text-[12px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
            Back to Bench
          </button>
        </div>
      )}

      {/* Quiet Machined Notice Strip on Wire Hazard or Power Block */}
      {!soloSpec &&
        (latestWireWarning || (powerState === "tripped" && powerTripReason)) && (
          <div className="machined absolute top-4 left-1/2 z-20 flex w-[min(560px,calc(100%-32px))] -translate-x-1/2 items-start justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400/90" />
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-[#F4F6FA]">
                  {latestWireWarning
                    ? latestWireWarning.title
                    : "Power blocked for safety"}
                </p>
                <p className="mt-0.5 text-[12px] text-[#8D95A5]">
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
                Mark Fixed
              </button>
              {latestWireWarning && (
                <button
                  type="button"
                  onClick={dismissWireWarning}
                  className="btn-icon h-7 w-7"
                  aria-label="Dismiss warning"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              )}
            </div>
          </div>
        )}

      {/* ONE FLOATING BOTTOM DOCK: Orbit · Steps · Wire · Explode · Power ON/OFF · Reset · Parts Gallery */}
      {!soloSpec && (
        <div className="absolute bottom-5 left-1/2 z-20 flex max-w-[calc(100%-24px)] -translate-x-1/2 flex-col items-center gap-2">
          {bench3DMode === "guided" && (
            <div className="machined flex flex-wrap items-center gap-3 px-3 py-1.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setGuidedPlaying(false);
                    setGuidedStep((s) => Math.max(0, s - 1));
                  }}
                  className="btn-icon h-7 w-7"
                  aria-label="Previous step"
                >
                  <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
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
                  aria-label={guidedPlaying ? "Pause steps" : "Play steps"}
                >
                  {guidedPlaying ? (
                    <Pause className="h-3.5 w-3.5 text-[#C4D5F2]" strokeWidth={1.6} />
                  ) : (
                    <Play className="h-3.5 w-3.5 text-[#C4D5F2]" strokeWidth={1.6} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGuidedPlaying(false);
                    setGuidedStep((s) => Math.min(maxSteps, s + 1));
                  }}
                  className="btn-icon h-7 w-7"
                  aria-label="Next step"
                >
                  <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              </div>

              <span className="font-mono text-[11px] text-[#C4D5F2] tabular">
                Step {Math.min(guidedStep, maxSteps)}/{maxSteps}
              </span>
              <span className="max-w-[280px] truncate text-[12px] text-[#F4F6FA]">
                {activeStepConn
                  ? activeStepConn.note
                  : "Press Play or Next to watch wires connect."}
              </span>
            </div>
          )}

          <div className="machined flex max-w-full items-center gap-1 overflow-x-auto p-1.5">
            <button
              type="button"
              onClick={() => setBench3DMode("orbit")}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors ${
                bench3DMode === "orbit"
                  ? "bg-[#F4F6FA] text-[#050608]"
                  : "text-[#8D95A5] hover:bg-white/[0.05] hover:text-[#F4F6FA]"
              }`}
            >
              <Compass className="h-3.5 w-3.5" strokeWidth={1.6} />
              Orbit
            </button>

            <button
              type="button"
              onClick={() => setBench3DMode("guided")}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors ${
                bench3DMode === "guided"
                  ? "bg-[#F4F6FA] text-[#050608]"
                  : "text-[#8D95A5] hover:bg-white/[0.05] hover:text-[#F4F6FA]"
              }`}
            >
              <ListOrdered className="h-3.5 w-3.5" strokeWidth={1.6} />
              Steps
            </button>

            <button
              type="button"
              onClick={() => setBench3DMode("wire")}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors ${
                bench3DMode === "wire"
                  ? "bg-[#F4F6FA] text-[#050608]"
                  : "text-[#8D95A5] hover:bg-white/[0.05] hover:text-[#F4F6FA]"
              }`}
            >
              <Cable className="h-3.5 w-3.5" strokeWidth={1.6} />
              Wire
            </button>

            <button
              type="button"
              onClick={() => setExplodedView((v) => !v)}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors ${
                explodedView
                  ? "border border-[#C4D5F2]/50 bg-[#151B27] text-[#F4F6FA]"
                  : "text-[#8D95A5] hover:bg-white/[0.05] hover:text-[#F4F6FA]"
              }`}
            >
              <Layers className="h-3.5 w-3.5" strokeWidth={1.6} />
              Explode
            </button>

            <div className="mx-0.5 h-5 w-px shrink-0 bg-white/[0.08]" />

            <button
              type="button"
              onClick={toggleVirtualPower}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#080A0F] px-2.5 text-[12px] font-medium whitespace-nowrap text-[#F4F6FA] transition-colors hover:border-white/[0.18]"
            >
              <span className={`h-1.5 w-1.5 rounded-full ${powerDotClass}`} />
              <Power className="h-3.5 w-3.5" strokeWidth={1.6} />
              {powerState === "energized" ? "Power ON" : "Power OFF"}
            </button>

            {bench3DMode === "wire" && userWires.length > 0 && (
              <button
                type="button"
                onClick={undoUserWire}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 text-[12px] whitespace-nowrap text-[#8D95A5] hover:bg-white/[0.05] hover:text-[#F4F6FA]"
              >
                <Undo2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                Undo
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setCameraView("isometric");
                setResetCameraNonce((n) => n + 1);
              }}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[12px] whitespace-nowrap text-[#8D95A5] hover:bg-white/[0.05] hover:text-[#F4F6FA]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              Reset
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors ${
                drawerOpen
                  ? "border-[#C4D5F2]/50 bg-[#151B27] text-[#F4F6FA]"
                  : "border-white/[0.08] bg-[#0B0D12] text-[#F4F6FA] hover:border-white/[0.18]"
              }`}
            >
              <Boxes className="h-3.5 w-3.5" strokeWidth={1.6} />
              Parts Gallery
            </button>
          </div>
        </div>
      )}

      {/* SLIDE-OVER 32-PART 3D GALLERY & SAFETY DRAWER (Closed by Default) */}
      {drawerOpen && (
        <aside className="absolute top-0 right-0 bottom-0 z-30 flex w-[min(340px,100vw)] flex-col border-l border-white/[0.08] bg-[#0B0D12]/96 backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#07090D] px-3 py-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDrawerTab("library")}
                className={`cursor-pointer rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  drawerTab === "library"
                    ? "bg-[#151923] text-[#F4F6FA]"
                    : "text-[#8D95A5] hover:text-[#F4F6FA]"
                }`}
              >
                32 Parts
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab("inspector")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  drawerTab === "inspector"
                    ? "bg-[#151923] text-[#F4F6FA]"
                    : "text-[#8D95A5] hover:text-[#F4F6FA]"
                }`}
              >
                Safety
                {unresolvedCriticalCount > 0 && (
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400/90" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="btn-icon h-7 w-7"
              aria-label="Close Parts Gallery"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          </div>

          {drawerTab === "library" && (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="space-y-2.5 border-b border-white/[0.07] p-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#525A6B]"
                    strokeWidth={1.5}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search sensors, motors, boards..."
                    className="input-field h-8 w-full pr-3 pl-8 text-[12px]"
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
                        className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                          active
                            ? "border-[#C4D5F2]/50 bg-[#151B27] text-[#F4F6FA]"
                            : "border-white/[0.07] text-[#8D95A5] hover:text-[#F4F6FA]"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="min-h-0 flex-1 divide-y divide-white/[0.05] overflow-y-auto">
                {filteredParts.map((part) => {
                  const isSelected = selectedLibraryId === part.id;
                  const onBench = placedComponents.includes(part.id);
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => setSelectedLibraryId(part.id)}
                      className={`w-full cursor-pointer px-3.5 py-2.5 text-left transition-colors ${
                        isSelected ? "bg-[#151923]" : "hover:bg-white/[0.02]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12.5px] font-medium text-[#F4F6FA]">
                          {part.name}
                        </span>
                        {onBench && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300/90" />
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#525A6B]">
                        <span>{part.category}</span>
                        <span className="font-mono tabular">
                          {part.typicalCurrentMa} mA
                        </span>
                      </div>
                    </button>
                  );
                })}
                {filteredParts.length === 0 && (
                  <p className="p-4 text-center text-[12px] text-[#525A6B]">
                    No matching parts found.
                  </p>
                )}
              </div>

              <div className="space-y-2.5 border-t border-white/[0.07] bg-[#080A0F] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-[#C4D5F2]">
                      {selectedPartSpec.category}
                    </span>
                    <h3 className="text-[13.5px] font-semibold text-[#F4F6FA]">
                      {selectedPartSpec.name}
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-[#8D95A5] tabular">
                    {selectedPartSpec.typicalCurrentMa} mA
                  </span>
                </div>

                <p className="text-[12px] leading-relaxed text-[#8D95A5]">
                  {selectedPartSpec.plainSummary}
                </p>

                <div className="grid grid-cols-2 divide-x divide-white/[0.07] border-y border-white/[0.07] py-2 text-[11.5px]">
                  <div className="pr-2">
                    <span className="block text-[10.5px] text-[#525A6B]">
                      Power
                    </span>
                    <span className="font-mono text-[#F4F6FA]">
                      {selectedPartSpec.operatingVoltage}
                    </span>
                  </div>
                  <div className="pl-2.5">
                    <span className="block text-[10.5px] text-[#525A6B]">
                      Signal
                    </span>
                    <span className="font-mono text-[#F4F6FA]">
                      {selectedPartSpec.logicLevel}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#8D95A5]">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400/90" />
                  <span>
                    <strong className="font-medium text-[#F4F6FA]">
                      Don&apos;t Break It:{" "}
                    </strong>
                    {selectedPartSpec.dontFryRule}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-0.5">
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
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                    {soloInspectPart === selectedPartSpec.id
                      ? "Exit Solo"
                      : "Solo 3D View"}
                  </button>

                  {placedComponents.includes(selectedPartSpec.id) ? (
                    <button
                      type="button"
                      onClick={() =>
                        removeComponentFromBench(selectedPartSpec.id)
                      }
                      disabled={placedComponents.length <= 1}
                      className="btn-secondary h-8 px-2 text-[11.5px] text-[#8D95A5] hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addComponentToBench(selectedPartSpec.id)}
                      className="btn-primary h-8 px-2 text-[11.5px]"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                      Add to Bench
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {drawerTab === "inspector" && (
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
              <div className="border-b border-white/[0.07] pb-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-[#8D95A5]">
                    Safety Score
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[15px] font-medium text-[#F4F6FA] tabular">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        unresolvedCriticalCount > 0
                          ? "bg-rose-400/90"
                          : "bg-emerald-300/90"
                      }`}
                    />
                    {safetyScorePct}%
                  </span>
                </div>
                {unresolvedCriticalCount > 0 && (
                  <button
                    type="button"
                    onClick={applyTopSafetyFix}
                    className="btn-primary mt-3 h-8 w-full text-[12px]"
                  >
                    Mark Top Tip Fixed ({unresolvedCriticalCount} open)
                  </button>
                )}
              </div>

              <div>
                <span className="mb-2 block text-[12px] font-medium text-[#8D95A5]">
                  Safety Checks
                </span>
                <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                  {blueprint.hazards.map((h) => {
                    const resolved = resolvedHazardIds.includes(h.id);
                    return (
                      <div
                        key={h.id}
                        className="flex items-start justify-between gap-2 py-2.5"
                      >
                        <div className="flex min-w-0 items-start gap-2">
                          <span
                            className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                              resolved
                                ? "bg-emerald-300/90"
                                : h.severity === "critical"
                                  ? "bg-rose-400/90"
                                  : "bg-white/75"
                            }`}
                          />
                          <p
                            className={`text-[12px] leading-snug ${
                              resolved
                                ? "text-[#525A6B] line-through"
                                : "text-[#F4F6FA]"
                            }`}
                          >
                            {h.title}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleHazardResolved(h.id)}
                          className="btn-ghost h-6 shrink-0 px-2 text-[11px]"
                        >
                          {resolved ? "Undo" : "Fix"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {userWires.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[12px] font-medium text-[#8D95A5]">
                      Your Wires ({userWires.length})
                    </span>
                    <button
                      type="button"
                      onClick={clearUserWires}
                      className="cursor-pointer text-[11px] text-[#525A6B] hover:text-rose-300"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                    {userWires.map((w) => (
                      <div
                        key={w.id}
                        className="py-2 font-mono text-[10.5px]"
                      >
                        <div className="flex items-center gap-1.5 text-[#F4F6FA]">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              w.hazard ? "bg-rose-400/90" : "bg-emerald-300/90"
                            }`}
                          />
                          <span className="truncate">
                            {w.fromPinLabel} → {w.toPinLabel}
                          </span>
                        </div>
                        {w.hazard && (
                          <p className="mt-0.5 pl-3 text-[10px] text-[#8D95A5]">
                            {w.hazard.title}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[12px] font-medium text-[#8D95A5]">
                    Setup Steps
                  </span>
                  <span className="font-mono text-[11px] text-[#525A6B] tabular">
                    {completedStepIds.length}/{blueprint.bringup_checklist.length}
                  </span>
                </div>
                <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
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
                          className="flex w-full cursor-pointer items-start gap-2 py-2.5 text-left"
                        >
                          <Check
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              done ? "text-emerald-300" : "text-[#525A6B]"
                            }`}
                            strokeWidth={1.6}
                          />
                          <span
                            className={`text-[12px] leading-snug ${
                              done
                                ? "text-[#525A6B] line-through"
                                : "text-[#F4F6FA]"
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
