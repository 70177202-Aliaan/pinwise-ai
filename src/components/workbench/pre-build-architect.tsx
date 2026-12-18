"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  X,
} from "lucide-react";
import { DEMO_PRESETS } from "@/lib/presets";
import {
  exportBomCsv,
  exportSvgAsPng,
  getCachedBlueprint,
  makeBlueprintCacheKey,
  saveCachedBlueprint,
  triggerBlobDownload,
} from "@/lib/hardware-engine";
import { useWorkbench } from "@/lib/workbench-context";
import type {
  ArchitectBlueprint,
  ArchitectMcuChoice,
  ArchitectSubTab,
} from "@/lib/types";
import { MermaidDiagram } from "./mermaid-diagram";
import { CircuitMapSvg } from "./circuit-map-svg";

const HardwareBanner3D = dynamic(
  () =>
    import("@/components/three/hardware-banner-3d").then((mod) => ({
      default: mod.HardwareBanner3D,
    })),
  { ssr: false }
);

const MCU_OPTIONS: { value: ArchitectMcuChoice; label: string }[] = [
  { value: "Auto", label: "Auto-Pick Board" },
  { value: "ESP32", label: "ESP32" },
  { value: "STM32", label: "STM32" },
  { value: "Arduino Uno", label: "Arduino Uno" },
  { value: "Raspberry Pi Pico", label: "Raspberry Pi Pico" },
];

function wireSwatch(colorName: string): string {
  const c = colorName.toLowerCase();
  if (c.includes("red") || c.includes("coral")) return "#E5534B";
  if (c.includes("black") || c.includes("brown")) return "#3F4652";
  if (c.includes("orange") || c.includes("yellow")) return "#E2A15F";
  if (c.includes("green")) return "#34D399";
  if (c.includes("cyan") || c.includes("blue")) return "#C8CFD8";
  return "#8E95A2";
}

export function PreBuildArchitect() {
  const {
    architectSubTab: subTab,
    setArchitectSubTab: setSubTab,
    activePresetId,
    loadPreset,
    description,
    setDescription,
    targetMcuChoice,
    setTargetMcuChoice,
    blueprint,
    setBlueprint,
    rejectionReason,
    setRejectionReason,
    resolvedHazardIds,
    toggleHazardResolved,
    completedStepIds,
    toggleStepCompleted,
    safetyScorePct,
    unresolvedCriticalCount,
    setActiveTab,
    setSoloInspectPart,
    userApiKey,
  } = useWorkbench();

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<{
    fileName: string;
    mimeType: string;
    dataBase64: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const circuitSvgRef = useRef<SVGSVGElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExportOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [exportOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg("Attachment exceeds the 8 MB limit.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAttachment({
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          dataBase64: reader.result,
        });
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const executeAudit = useCallback(
    async (promptText: string, mcuChoice: ArchitectMcuChoice) => {
      const trimmed = promptText.trim();
      if (!trimmed) {
        setErrorMsg("Describe the hardware circuit or robot you want to build.");
        return;
      }
      setErrorMsg(null);
      setRejectionReason(null);

      const defaultTier = "Student Low-Cost";
      if (!attachment) {
        const cacheKey = makeBlueprintCacheKey(trimmed, mcuChoice, defaultTier);
        const cached = getCachedBlueprint(cacheKey);
        if (cached) {
          setBlueprint(cached, "Cached locally");
          setSubTab("audit");
          return;
        }
      }

      setLoading(true);
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 55_000);

      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (userApiKey) {
          headers["x-user-gemini-key"] = userApiKey;
        }

        const res = await fetch("/api/architect", {
          method: "POST",
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            description: trimmed,
            targetMcu: mcuChoice,
            budgetTier: defaultTier,
            attachment: attachment || undefined,
          }),
        });

        const data = (await res.json()) as {
          blueprint?: ArchitectBlueprint;
          model_used?: string;
          model?: string;
          error?: string;
        };

        if (!res.ok || !data.blueprint) {
          setErrorMsg(
            data.error ||
              "Could not generate blueprint right now. Please retry or select a preset."
          );
          return;
        }

        if (!data.blueprint.is_valid_hardware_request) {
          setRejectionReason(
            data.blueprint.rejection_reason ||
              "This prompt does not describe an electronics, sensor, or robotics build."
          );
          return;
        }

        if (!attachment) {
          const cacheKey = makeBlueprintCacheKey(trimmed, mcuChoice, defaultTier);
          saveCachedBlueprint(cacheKey, data.blueprint);
        }

        setBlueprint(
          data.blueprint,
          data.model_used || data.model || "gemini-2.5-flash"
        );
        setSubTab("audit");
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          setErrorMsg(
            "The model took too long to respond. Please retry or switch to one of the presets."
          );
        } else {
          setErrorMsg(
            "Unable to reach the blueprint service. Check your connection or try a built-in preset."
          );
        }
      } finally {
        window.clearTimeout(timeoutId);
        setLoading(false);
      }
    },
    [attachment, setBlueprint, setRejectionReason, setSubTab, userApiKey]
  );

  const handleRunAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeAudit(description, targetMcuChoice);
  };

  const handleCopyFirmware = async () => {
    const code = blueprint.starter_firmware?.code || blueprint.starter_code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const flashNote = (msg: string) => {
    setDownloadNote(msg);
    setExportOpen(false);
    setTimeout(() => setDownloadNote(null), 2400);
  };

  const handleDownloadSvg = () => {
    if (!circuitSvgRef.current) return;
    const xml = new XMLSerializer().serializeToString(circuitSvgRef.current);
    const slug = blueprint.project_title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_");
    triggerBlobDownload(
      xml,
      `${slug}_circuit.svg`,
      "image/svg+xml;charset=utf-8"
    );
    flashNote(`Exported ${slug}_circuit.svg`);
  };

  const handleDownloadPng = () => {
    if (!circuitSvgRef.current) return;
    const slug = blueprint.project_title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_");
    exportSvgAsPng(circuitSvgRef.current, `${slug}_circuit.png`);
    flashNote(`Exported ${slug}_circuit.png`);
  };

  const handleDownloadFirmware = () => {
    const filename =
      blueprint.firmware_filename ||
      blueprint.starter_firmware?.filename ||
      "pinwise_firmware.ino";
    const code =
      blueprint.starter_code || blueprint.starter_firmware?.code || "";
    triggerBlobDownload(code, filename, "text/plain;charset=utf-8");
    flashNote(`Exported ${filename}`);
  };

  const handleDownloadBom = () => {
    exportBomCsv(blueprint);
    flashNote("Exported BOM CSV");
  };

  const totalPkr = blueprint.bom.reduce((s, b) => s + b.estimated_cost_pkr, 0);
  const totalUsd = blueprint.bom.reduce((s, b) => s + b.estimated_cost_usd, 0);

  const SUB_TABS: { id: ArchitectSubTab; label: string; count: number }[] = [
    { id: "audit", label: "Safety Audit", count: blueprint.hazards.length },
    {
      id: "circuit",
      label: "Circuit Map",
      count: blueprint.wiring_svg_connections.length,
    },
    { id: "pinout", label: "Pinout", count: blueprint.pinout_matrix.length },
    { id: "bom", label: "BOM & Power", count: blueprint.bom.length },
    {
      id: "firmware",
      label: "Firmware",
      count: blueprint.bringup_checklist.length,
    },
  ];

  const safetyDot =
    unresolvedCriticalCount > 0
      ? "#E5534B"
      : safetyScorePct >= 80
        ? "#34D399"
        : "#E2A15F";

  return (
    <div className="flex min-h-[calc(100vh-48px)] flex-col lg:flex-row">
      {/* LEFT COMMAND RAIL (w-[340px], flat, zero nested card walls) */}
      <aside className="w-full shrink-0 border-b border-white/[0.07] bg-[#090B0E] p-5 lg:w-[340px] lg:border-b-0 lg:border-r">
        {/* Single Machined Prompt Composer */}
        <form
          onSubmit={handleRunAudit}
          className="rounded-xl border border-white/[0.09] border-t-white/[0.13] bg-[#101319] p-3.5"
        >
          <textarea
            id="project-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the circuit or robot you want to build..."
            className="w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-[#F5F6F8] placeholder:text-[#525866] focus:outline-none"
          />

          {attachment && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-white/[0.08] bg-[#0A0C10] px-2.5 py-1.5">
              <span className="truncate font-mono text-[11px] text-[#E2A15F]">
                {attachment.fileName}
              </span>
              <button
                type="button"
                onClick={() => {
                  setAttachment(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="cursor-pointer text-[#8E95A2] hover:text-[#F5F6F8]"
                aria-label="Remove attachment"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          )}

          {/* Integrated Bottom Control Row */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <select
                id="mcu-select"
                aria-label="Target MCU"
                value={targetMcuChoice}
                onChange={(e) =>
                  setTargetMcuChoice(e.target.value as ArchitectMcuChoice)
                }
                className="h-8 min-w-0 flex-1 cursor-pointer truncate rounded-md border border-white/[0.08] bg-[#0A0C10] px-2 text-[12px] text-[#8E95A2] focus:border-[#E2A15F]/50 focus:text-[#F5F6F8] focus:outline-none"
              >
                {MCU_OPTIONS.map((o) => (
                  <option
                    key={o.value}
                    value={o.value}
                    className="bg-[#0C0E12] text-[#F5F6F8]"
                  >
                    {o.label}
                  </option>
                ))}
              </select>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-icon h-8 w-8 shrink-0"
                title="Attach datasheet or photo"
                aria-label="Attach datasheet or photo"
              >
                <Paperclip className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary h-8 px-3.5 text-[12.5px]"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.6} />
                  Generating
                </>
              ) : (
                <>
                  Generate
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Quiet Inline Error Notice (Zero Red Banner Cards) */}
        {errorMsg && (
          <div className="mt-3 flex items-start gap-2 px-1 text-[12px] leading-relaxed text-[#F5F6F8]">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E5534B]" />
            <span>{errorMsg}</span>
          </div>
        )}

        {rejectionReason && (
          <div className="mt-3 flex items-start gap-2 px-1 text-[12px] leading-relaxed text-[#8E95A2]">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E2A15F]" />
            <span>{rejectionReason}</span>
          </div>
        )}

        {/* Quiet Flat Presets Index (Zero Cards, Zero Green Badges) */}
        <div className="mt-7">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[12px] font-medium text-[#8E95A2]">
              Presets
            </span>
            <span className="text-[11px] text-[#525866]">Instant load</span>
          </div>
          <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {DEMO_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    loadPreset(preset.id);
                    setErrorMsg(null);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 px-1.5 py-2.5 text-left transition-colors ${
                    active
                      ? "text-[#F5F6F8]"
                      : "text-[#8E95A2] hover:text-[#F5F6F8]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: active ? "#E2A15F" : "transparent",
                      }}
                    />
                    <span className="truncate text-[13px] font-medium">
                      {preset.shortTag}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-[#525866]">
                    {preset.mcu}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* RIGHT MAIN WORKSPACE (Editorial, Spacious, Zero Clutter) */}
      <section className="min-w-0 flex-1 px-6 py-6 lg:px-9">
        <div className="mx-auto max-w-5xl space-y-6">
          {/* PANORAMIC 3D BLUEPRINT STAGE BANNER (h-[210px]) */}
          <div className="machined relative h-[210px] w-full overflow-hidden rounded-xl bg-[#0A0C10]">
            <HardwareBanner3D
              components={blueprint.component_models}
              cameraOffset={[0.15, 3.55, 5.1]}
            />

            {/* Subtle left contrast fade */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, rgba(10,12,16,0.92) 0%, rgba(10,12,16,0.52) 45%, rgba(10,12,16,0.12) 100%)",
              }}
            />

            {/* Top-Right Refined Action Controls: Export Dropdown + Open Full 3D */}
            <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
              <div ref={exportMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setExportOpen((v) => !v)}
                  className="btn-secondary h-8 px-3 text-[12px]"
                  aria-expanded={exportOpen}
                >
                  Export
                  <ChevronDown className="h-3.5 w-3.5 text-[#8E95A2]" strokeWidth={1.5} />
                </button>

                {exportOpen && (
                  <div className="machined absolute right-0 mt-1.5 w-48 overflow-hidden bg-[#0C0E12] py-1">
                    <button
                      type="button"
                      onClick={handleDownloadPng}
                      className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-[#F5F6F8] hover:bg-white/[0.05]"
                    >
                      <ImageIcon className="h-3.5 w-3.5 text-[#8E95A2]" strokeWidth={1.5} />
                      PNG Diagram
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSvg}
                      className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-[#F5F6F8] hover:bg-white/[0.05]"
                    >
                      <Download className="h-3.5 w-3.5 text-[#8E95A2]" strokeWidth={1.5} />
                      SVG Diagram
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadFirmware}
                      className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-[#F5F6F8] hover:bg-white/[0.05]"
                    >
                      <Code2 className="h-3.5 w-3.5 text-[#8E95A2]" strokeWidth={1.5} />
                      Firmware ({blueprint.firmware_filename.endsWith(".c") ? ".c" : ".ino"})
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadBom}
                      className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-[#F5F6F8] hover:bg-white/[0.05]"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-[#8E95A2]" strokeWidth={1.5} />
                      BOM (.csv)
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSoloInspectPart(null);
                  setActiveTab("bench3d");
                }}
                className="btn-primary h-8 px-3 text-[12px]"
              >
                Open Full 3D
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>

            {/* Bottom-Left Project Title & Quiet Single Spec Line */}
            <div className="pointer-events-none absolute bottom-5 left-5 right-5 z-10 max-w-xl">
              <h1 className="font-display truncate text-[22px] font-semibold leading-tight text-[#F5F6F8]">
                {blueprint.project_title}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#8E95A2]">
                <span className="font-mono text-[#F5F6F8]">
                  {blueprint.recommended_mcu}
                </span>
                <span className="text-white/20">·</span>
                <span className="font-mono tabular">
                  {blueprint.power_budget.total_ma_peak} mA peak
                </span>
                <span className="text-white/20">·</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[#F5F6F8] tabular">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: safetyDot }}
                  />
                  Safety {safetyScorePct}%
                </span>
                <span className="text-white/20">·</span>
                <span className="font-mono tabular">
                  {unresolvedCriticalCount} critical
                </span>
              </div>
              {downloadNote && (
                <p className="mt-1.5 text-[11.5px] text-[#34D399]">
                  {downloadNote}
                </p>
              )}
            </div>
          </div>

          {/* Clean Borderless Sub-Navigation */}
          <div
            role="tablist"
            aria-label="Blueprint views"
            className="flex overflow-x-auto border-b border-white/[0.07]"
          >
            {SUB_TABS.map((t) => {
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSubTab(t.id)}
                  className={`relative cursor-pointer whitespace-nowrap px-4 py-3 text-[13px] font-medium transition-colors first:pl-0 ${
                    active
                      ? "text-[#F5F6F8]"
                      : "text-[#8E95A2] hover:text-[#F5F6F8]"
                  }`}
                >
                  {t.label}
                  <span className="ml-1.5 font-mono text-[11px] text-[#525866] tabular">
                    {t.count}
                  </span>
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#F5F6F8]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* SUB-TAB 1: FLAT SWISS SAFETY AUDIT LIST (ZERO BOXED ALERT CARDS) */}
          {subTab === "audit" && (
            <div className="divide-y divide-white/[0.07]">
              {blueprint.hazards.map((h) => {
                const resolved = resolvedHazardIds.includes(h.id);
                const dotColor = resolved
                  ? "#34D399"
                  : h.severity === "critical"
                    ? "#E5534B"
                    : "#E2A15F";

                return (
                  <div
                    key={h.id}
                    className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-start"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: dotColor }}
                        />
                        <h3
                          className={`text-[14.5px] font-medium ${
                            resolved
                              ? "text-[#525866] line-through"
                              : "text-[#F5F6F8]"
                          }`}
                        >
                          {h.title}
                        </h3>
                        <span className="font-mono text-[11.5px] text-[#525866]">
                          {h.affectedPins}
                        </span>
                      </div>

                      <p className="pl-4 text-[13px] leading-relaxed text-[#8E95A2]">
                        {h.description}
                      </p>

                      <p className="pl-4 text-[13px] leading-relaxed text-[#F5F6F8]">
                        <span className="mr-1.5 font-medium text-[#E2A15F]">
                          Fix:
                        </span>
                        {h.fix}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleHazardResolved(h.id)}
                      className={
                        resolved
                          ? "btn-ghost shrink-0 text-[#34D399]"
                          : "btn-secondary h-8 shrink-0 px-3 text-[12px]"
                      }
                    >
                      {resolved ? (
                        <>
                          <Check className="h-3.5 w-3.5" strokeWidth={1.6} />
                          Resolved
                        </>
                      ) : (
                        "Resolve"
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* SUB-TAB 2: CIRCUIT MAP */}
          {subTab === "circuit" && (
            <CircuitMapSvg blueprint={blueprint} svgRef={circuitSvgRef} />
          )}

          {/* SUB-TAB 3: PINOUT TABLE */}
          {subTab === "pinout" && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[12px] font-medium text-[#525866]">
                    <th className="py-2.5 pr-4">Component Pin</th>
                    <th className="px-4 py-2.5">MCU Pin</th>
                    <th className="px-4 py-2.5">Wire</th>
                    <th className="px-4 py-2.5">Voltage</th>
                    <th className="px-4 py-2.5">Signal</th>
                    <th className="py-2.5 pl-4">Safety Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-[12.5px]">
                  {blueprint.pinout_matrix.map((row, idx) => (
                    <tr
                      key={`${row.componentPin}-${idx}`}
                      className="transition-colors hover:bg-white/[0.02]"
                    >
                      <td className="py-3 pr-4 font-mono font-medium text-[#F5F6F8]">
                        {row.componentPin}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#E2A15F]">
                        {row.mcuPin}
                      </td>
                      <td className="px-4 py-3 text-[#F5F6F8]">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full border border-white/20"
                            style={{ backgroundColor: wireSwatch(row.wireColor) }}
                          />
                          {row.wireColor}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[#F5F6F8] tabular">
                        {row.voltage}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11.5px] text-[#8E95A2]">
                        {row.signalType}
                      </td>
                      <td className="py-3 pl-4 text-[#8E95A2]">
                        {row.safetyNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* SUB-TAB 4: BOM & POWER */}
          {subTab === "bom" && (
            <div className="space-y-8">
              {/* Clean Horizontal Power Telemetry Strip */}
              <div className="grid grid-cols-2 border-y border-white/[0.07] sm:grid-cols-4">
                {[
                  {
                    label: "Idle Draw",
                    value: `${blueprint.power_budget.total_ma_idle} mA`,
                  },
                  {
                    label: "Peak Load",
                    value: `${blueprint.power_budget.total_ma_peak} mA`,
                  },
                  {
                    label: "Est. Runtime",
                    value: `~${blueprint.power_budget.estimated_runtime_hours} h`,
                  },
                  {
                    label: "Recommended Supply",
                    value: blueprint.power_budget.recommended_battery,
                  },
                ].map((stat, idx) => (
                  <div
                    key={stat.label}
                    className={`py-4 ${idx > 0 ? "border-l border-white/[0.07] pl-4" : "pr-4"}`}
                  >
                    <span className="block text-[11.5px] text-[#525866]">
                      {stat.label}
                    </span>
                    <span className="mt-1 block truncate font-mono text-[14px] font-medium text-[#F5F6F8] tabular">
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>

              {/* Minimalist BOM Table */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[13.5px] font-medium text-[#F5F6F8]">
                    Bill of Materials
                  </h3>
                  <span className="font-mono text-[12px] text-[#E2A15F] tabular">
                    PKR {totalPkr.toLocaleString()} · ${totalUsd.toFixed(2)}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[660px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-[12px] font-medium text-[#525866]">
                        <th className="py-2.5 pr-4">Component</th>
                        <th className="px-3 py-2.5">Qty</th>
                        <th className="px-3 py-2.5">Load</th>
                        <th className="px-3 py-2.5">PKR</th>
                        <th className="px-3 py-2.5">USD</th>
                        <th className="py-2.5 pl-3">Purpose</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-[12.5px]">
                      {blueprint.bom.map((item, idx) => (
                        <tr
                          key={`${item.part}-${idx}`}
                          className="transition-colors hover:bg-white/[0.02]"
                        >
                          <td className="py-3 pr-4 font-medium text-[#F5F6F8]">
                            {item.part}
                            <span className="block font-mono text-[11px] font-normal text-[#525866]">
                              {item.spec}
                            </span>
                          </td>
                          <td className="px-3 py-3 font-mono text-[#E2A15F]">
                            {item.quantity}
                          </td>
                          <td className="px-3 py-3 font-mono text-[#F5F6F8] tabular">
                            {item.current_ma} mA
                          </td>
                          <td className="px-3 py-3 font-mono text-[#F5F6F8] tabular">
                            {item.estimated_cost_pkr.toLocaleString()}
                          </td>
                          <td className="px-3 py-3 font-mono text-[#8E95A2] tabular">
                            ${item.estimated_cost_usd.toFixed(2)}
                          </td>
                          <td className="py-3 pl-3 text-[#8E95A2]">
                            {item.purpose}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* System Block Diagram */}
              <div>
                <h3 className="mb-3 text-[13.5px] font-medium text-[#F5F6F8]">
                  System Block Diagram
                </h3>
                <MermaidDiagram chart={blueprint.mermaid_diagram} />
              </div>
            </div>
          )}

          {/* SUB-TAB 5: FIRMWARE & CHECKLIST */}
          {subTab === "firmware" && (
            <div className="space-y-8">
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-[12.5px] text-[#E2A15F]">
                    {blueprint.firmware_filename ||
                      blueprint.starter_firmware.filename}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyFirmware}
                      className="btn-ghost h-8 px-2.5 text-[12px]"
                    >
                      {copiedCode ? (
                        <>
                          <Check
                            className="h-3.5 w-3.5 text-[#34D399]"
                            strokeWidth={1.6}
                          />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Copy
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadFirmware}
                      className="btn-secondary h-8 px-3 text-[12px]"
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Download
                    </button>
                  </div>
                </div>
                <pre className="overflow-x-auto rounded-xl border border-white/[0.07] bg-[#0A0C10] p-4 font-mono text-[12px] leading-relaxed text-[#E4E7EC]">
                  <code>
                    {blueprint.starter_code || blueprint.starter_firmware.code}
                  </code>
                </pre>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[13.5px] font-medium text-[#F5F6F8]">
                    Bring-Up Sequence
                  </h3>
                  <span className="font-mono text-[11.5px] text-[#8E95A2] tabular">
                    {completedStepIds.length}/{blueprint.bringup_checklist.length}{" "}
                    verified
                  </span>
                </div>
                <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                  {blueprint.bringup_checklist
                    .slice()
                    .sort((a, b) => a.order - b.order)
                    .map((step) => {
                      const done = completedStepIds.includes(step.id);
                      return (
                        <label
                          key={step.id}
                          className="flex cursor-pointer items-start gap-3 py-3.5 transition-colors hover:bg-white/[0.015]"
                        >
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() => toggleStepCompleted(step.id)}
                            className="mt-1 h-4 w-4 cursor-pointer accent-[#E2A15F]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[11px] text-[#E2A15F]">
                                {String(step.order).padStart(2, "0")}
                              </span>
                              <span
                                className={`text-[13.5px] font-medium ${
                                  done
                                    ? "text-[#525866] line-through"
                                    : "text-[#F5F6F8]"
                                }`}
                              >
                                {step.title}
                              </span>
                              <span className="font-mono text-[10.5px] text-[#525866]">
                                {step.powerState.replace("_", " ")}
                              </span>
                            </div>
                            <p className="mt-1 text-[12.5px] text-[#8E95A2]">
                              {step.instruction}
                            </p>
                            <p className="mt-1 font-mono text-[11.5px] text-[#34D399]">
                              Expected: {step.expectedResult}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {/* Hidden SVG mount so PNG/SVG export works seamlessly from any sub-tab */}
          {subTab !== "circuit" && (
            <div className="sr-only" aria-hidden="true">
              <CircuitMapSvg blueprint={blueprint} svgRef={circuitSvgRef} />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
