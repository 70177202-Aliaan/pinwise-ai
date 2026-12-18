"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  Cable,
  Camera,
  Check,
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
import type { CameraViewPreset } from "./bench-3d-canvas";

const Bench3DCanvas = dynamic(
  () =>
    import("./bench-3d-canvas").then((mod) => ({
      default: mod.Bench3DCanvas,
    })),
  { ssr: false }
);

const CAMERA_CYCLE: CameraViewPreset[] = ["isometric", "top", "hero", "front"];
const CAMERA_LABELS: Record<CameraViewPreset, string> = {
  isometric: "Iso View",
  top: "Top View",
  hero: "Low View",
  front: "Front View",
};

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
  const [categoryFilter, setCategoryFilter] = useState<"All" | PartCategory>(
    "All"
  );
  const [selectedLibraryId, setSelectedLibraryId] =
    useState<ComponentModelId>("esp32");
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

  const powerDotColor =
    powerState === "energized"
      ? "#34D399"
      : powerState === "tripped"
        ? "#E5534B"
        : "#525866";

  const cycleCameraView = () => {
    const nextIdx = (CAMERA_CYCLE.indexOf(cameraView) + 1) % CAMERA_CYCLE.length;
    setCameraView(CAMERA_CYCLE[nextIdx]);
  };

  return (
    <div className="flex h-[calc(100vh-48px)] w-full overflow-hidden bg-[#060709]">
      {/* FULL-BLEED CAD 3D HARDWARE STUDIO */}
      <div className="relative h-full min-w-0 flex-1">
        <Bench3DCanvas
          active={isActive}
          mode={bench3DMode}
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
          <div className="machined absolute left-4 top-4 z-20 flex items-center gap-3 px-3.5 py-2">
            <div>
              <span className="block text-[11px] text-[#E2A15F]">
                Solo 3D Inspection
              </span>
              <span className="text-[13px] font-medium text-[#F5F6F8]">
                {soloSpec.name}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSoloInspectPart(null)}
              className="btn-secondary h-7 px-2.5 text-[12px]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
              Return to Bench
            </button>
          </div>
        )}

        {/* Drawer Toggle Trigger */}
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="btn-secondary absolute right-4 top-4 z-20 h-8 px-2.5 text-[12px]"
          aria-label={drawerOpen ? "Collapse right panel" : "Expand right panel"}
        >
          {drawerOpen ? (
            <>
              <PanelRightClose className="h-3.5 w-3.5" strokeWidth={1.5} />
              Hide Panel
            </>
          ) : (
            <>
              <PanelRightOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
              Library &amp; Inspector
            </>
          )}
        </button>

        {/* Quiet Machined Notice Strip on Wire Hazard or Power Trip (Zero Red Boxes) */}
        {!soloSpec &&
          (latestWireWarning || (powerState === "tripped" && powerTripReason)) && (
            <div className="machined absolute left-1/2 top-4 z-20 flex w-[min(560px,calc(100%-32px))] -translate-x-1/2 items-start justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E5534B]" />
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-[#F5F6F8]">
                    {latestWireWarning
                      ? latestWireWarning.title
                      : "Pre-Power Safety Gate Tripped"}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#8E95A2]">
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
                    aria-label="Dismiss notice"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>
          )}

        {/* Slim Machined Floating Bottom Dock */}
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
                    <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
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
                      <Pause className="h-3.5 w-3.5 text-[#E2A15F]" strokeWidth={1.5} />
                    ) : (
                      <Play className="h-3.5 w-3.5 text-[#E2A15F]" strokeWidth={1.5} />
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
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>

                <span className="font-mono text-[11px] text-[#E2A15F] tabular">
                  {Math.min(guidedStep, maxSteps)}/{maxSteps}
                </span>
                <span className="max-w-[300px] truncate text-[12px] text-[#F5F6F8]">
                  {activeStepConn
                    ? `${activeStepConn.fromComponent.toUpperCase()}.${activeStepConn.fromPin} → ${activeStepConn.toComponent.toUpperCase()}.${activeStepConn.toPin} · ${activeStepConn.note}`
                    : "Step forward to assemble wires."}
                </span>
              </div>
            )}

            <div className="machined flex max-w-full items-center gap-1 overflow-x-auto p-1.5">
              <button
                type="button"
                onClick={() => setBench3DMode("orbit")}
                className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[12px] font-medium transition-colors ${
                  bench3DMode === "orbit"
                    ? "bg-[#F5F6F8] text-[#060709]"
                    : "text-[#8E95A2] hover:bg-white/[0.05] hover:text-[#F5F6F8]"
                }`}
              >
                <Compass className="h-3.5 w-3.5" strokeWidth={1.5} />
                Orbit
              </button>

              <button
                type="button"
                onClick={() => setBench3DMode("guided")}
                className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[12px] font-medium transition-colors ${
                  bench3DMode === "guided"
                    ? "bg-[#F5F6F8] text-[#060709]"
                    : "text-[#8E95A2] hover:bg-white/[0.05] hover:text-[#F5F6F8]"
                }`}
              >
                <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
                Guided Steps
              </button>

              <button
                type="button"
                onClick={() => setBench3DMode("wire")}
                className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[12px] font-medium transition-colors ${
                  bench3DMode === "wire"
                    ? "bg-[#F5F6F8] text-[#060709]"
                    : "text-[#8E95A2] hover:bg-white/[0.05] hover:text-[#F5F6F8]"
                }`}
              >
                <Cable className="h-3.5 w-3.5" strokeWidth={1.5} />
                Click-to-Wire
              </button>

              <div className="mx-0.5 h-5 w-px shrink-0 bg-white/[0.08]" />

              <button
                type="button"
                onClick={toggleVirtualPower}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-white/[0.08] bg-[#0A0C10] px-2.5 text-[12px] font-medium text-[#F5F6F8] transition-colors hover:border-white/[0.18]"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: powerDotColor }}
                />
                <Power className="h-3.5 w-3.5" strokeWidth={1.5} />
                {powerState === "energized" ? "Power ON" : "Power OFF"}
              </button>

              <button
                type="button"
                onClick={cycleCameraView}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[12px] text-[#8E95A2] transition-colors hover:bg-white/[0.05] hover:text-[#F5F6F8]"
                title="Cycle CAD camera angles"
              >
                <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
                {CAMERA_LABELS[cameraView]}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCameraView("isometric");
                  setResetCameraNonce((n) => n + 1);
                }}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[12px] text-[#8E95A2] transition-colors hover:bg-white/[0.05] hover:text-[#F5F6F8]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                Reset
              </button>

              <button
                type="button"
                onClick={undoUserWire}
                disabled={userWires.length === 0}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[12px] text-[#8E95A2] transition-colors hover:bg-white/[0.05] hover:text-[#F5F6F8] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Undo2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                Undo
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CLEAN TOGGLEABLE RIGHT PANEL (w-[320px], #0A0C10) */}
      {drawerOpen && (
        <aside className="flex h-full w-[320px] shrink-0 flex-col border-l border-white/[0.07] bg-[#0A0C10]">
          <div className="grid grid-cols-2 border-b border-white/[0.07] bg-[#060709]">
            <button
              type="button"
              onClick={() => setDrawerTab("library")}
              className={`relative cursor-pointer py-2.5 text-[12.5px] font-medium transition-colors ${
                drawerTab === "library"
                  ? "text-[#F5F6F8]"
                  : "text-[#8E95A2] hover:text-[#F5F6F8]"
              }`}
            >
              32-Part Library
              {drawerTab === "library" && (
                <span className="absolute inset-x-4 bottom-0 h-[1.5px] bg-[#F5F6F8]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab("inspector")}
              className={`relative cursor-pointer py-2.5 text-[12.5px] font-medium transition-colors ${
                drawerTab === "inspector"
                  ? "text-[#F5F6F8]"
                  : "text-[#8E95A2] hover:text-[#F5F6F8]"
              }`}
            >
              Inspector
              {unresolvedCriticalCount > 0 && (
                <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#E5534B] align-middle" />
              )}
              {drawerTab === "inspector" && (
                <span className="absolute inset-x-4 bottom-0 h-[1.5px] bg-[#F5F6F8]" />
              )}
            </button>
          </div>

          {drawerTab === "library" && (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="space-y-2.5 border-b border-white/[0.07] p-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#525866]"
                    strokeWidth={1.5}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search 32 parts or pins..."
                    className="input-field h-8 w-full pl-8 pr-3 text-[12px]"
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
                            ? "border-[#E2A15F]/50 bg-[#12151B] text-[#E2A15F]"
                            : "border-white/[0.07] text-[#8E95A2] hover:text-[#F5F6F8]"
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
                        isSelected ? "bg-[#12151B]" : "hover:bg-white/[0.02]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12.5px] font-medium text-[#F5F6F8]">
                          {part.name}
                        </span>
                        {onBench && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#34D399]" />
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#525866]">
                        <span>{part.category}</span>
                        <span className="font-mono tabular">
                          {part.typicalCurrentMa} mA
                        </span>
                      </div>
                    </button>
                  );
                })}
                {filteredParts.length === 0 && (
                  <p className="p-4 text-center text-[12px] text-[#525866]">
                    No matching parts found.
                  </p>
                )}
              </div>

              <div className="space-y-2.5 border-t border-white/[0.07] bg-[#0C0E12] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-[#E2A15F]">
                      {selectedPartSpec.category}
                    </span>
                    <h3 className="text-[13.5px] font-semibold text-[#F5F6F8]">
                      {selectedPartSpec.name}
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-[#8E95A2] tabular">
                    {selectedPartSpec.typicalCurrentMa} mA
                  </span>
                </div>

                <div className="grid grid-cols-2 divide-x divide-white/[0.07] border-y border-white/[0.07] py-2 text-[11.5px]">
                  <div className="pr-2">
                    <span className="block text-[10.5px] text-[#525866]">
                      Supply
                    </span>
                    <span className="font-mono text-[#F5F6F8]">
                      {selectedPartSpec.operatingVoltage}
                    </span>
                  </div>
                  <div className="pl-2.5">
                    <span className="block text-[10.5px] text-[#525866]">
                      Logic
                    </span>
                    <span className="font-mono text-[#F5F6F8]">
                      {selectedPartSpec.logicLevel}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#8E95A2]">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E5534B]" />
                  <span>
                    <strong className="font-medium text-[#F5F6F8]">
                      Don&apos;t Fry It:{" "}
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
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
                    {soloInspectPart === selectedPartSpec.id
                      ? "Exit Solo"
                      : "Inspect Solo"}
                  </button>

                  {placedComponents.includes(selectedPartSpec.id) ? (
                    <button
                      type="button"
                      onClick={() =>
                        removeComponentFromBench(selectedPartSpec.id)
                      }
                      disabled={placedComponents.length <= 1}
                      className="btn-secondary h-8 px-2 text-[11.5px] text-[#8E95A2] hover:text-[#E5534B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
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
              {/* Quiet Live Safety Summary */}
              <div className="border-b border-white/[0.07] pb-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-[#8E95A2]">
                    Safety Score
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[15px] font-medium text-[#F5F6F8] tabular">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor:
                          unresolvedCriticalCount > 0
                            ? "#E5534B"
                            : safetyScorePct >= 80
                              ? "#34D399"
                              : "#E2A15F",
                      }}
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
                    Apply Fix ({unresolvedCriticalCount} critical)
                  </button>
                )}
              </div>

              {/* Active Hazards */}
              <div>
                <span className="mb-2 block text-[12px] font-medium text-[#8E95A2]">
                  Audit Checks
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
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: resolved
                                ? "#34D399"
                                : h.severity === "critical"
                                  ? "#E5534B"
                                  : "#E2A15F",
                            }}
                          />
                          <p
                            className={`text-[12px] leading-snug ${
                              resolved
                                ? "text-[#525866] line-through"
                                : "text-[#F5F6F8]"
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
                          {resolved ? "Undo" : "Apply Fix"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* User Wires */}
              {userWires.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[12px] font-medium text-[#8E95A2]">
                      Routed Wires ({userWires.length})
                    </span>
                    <button
                      type="button"
                      onClick={clearUserWires}
                      className="cursor-pointer text-[11px] text-[#525866] hover:text-[#E5534B]"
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
                        <div className="flex items-center gap-1.5 text-[#F5F6F8]">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: w.hazard
                                ? "#E5534B"
                                : "#34D399",
                            }}
                          />
                          <span className="truncate">
                            {w.fromPinLabel} → {w.toPinLabel}
                          </span>
                        </div>
                        {w.hazard && (
                          <p className="mt-0.5 pl-3 text-[10px] text-[#8E95A2]">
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
                  <span className="text-[12px] font-medium text-[#8E95A2]">
                    Bring-Up Checklist
                  </span>
                  <span className="font-mono text-[11px] text-[#525866] tabular">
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
                              done ? "text-[#34D399]" : "text-[#525866]"
                            }`}
                            strokeWidth={1.6}
                          />
                          <span
                            className={`text-[12px] leading-snug ${
                              done
                                ? "text-[#525866] line-through"
                                : "text-[#F5F6F8]"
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
