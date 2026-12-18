"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  BatteryCharging,
  Box,
  Check,
  CheckCircle2,
  ClipboardList,
  Code2,
  Copy,
  Download,
  FileSpreadsheet,
  FileUp,
  Image as ImageIcon,
  Info,
  Loader2,
  Sparkles,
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
  BudgetTier,
} from "@/lib/types";
import { RiskMeter } from "./risk-meter";
import { MermaidDiagram } from "./mermaid-diagram";
import { CircuitMapSvg } from "./circuit-map-svg";

const MCU_OPTIONS: { value: ArchitectMcuChoice; label: string }[] = [
  { value: "Auto", label: "Auto-Pick Best Board (Beginner Mode)" },
  { value: "ESP32", label: "ESP32" },
  { value: "STM32", label: "STM32" },
  { value: "Arduino Uno", label: "Arduino Uno" },
  { value: "Raspberry Pi Pico", label: "Raspberry Pi Pico" },
];

const BUDGET_TIERS: BudgetTier[] = ["Student Low-Cost", "Standard Lab", "Pro"];

function wireSwatch(colorName: string): string {
  const c = colorName.toLowerCase();
  if (c.includes("red") || c.includes("coral")) return "#EF4444";
  if (c.includes("black") || c.includes("brown")) return "#3F4652";
  if (c.includes("orange")) return "#D98A4E";
  if (c.includes("yellow")) return "#F59E0B";
  if (c.includes("green")) return "#10B981";
  if (c.includes("cyan")) return "#00D4FF";
  if (c.includes("blue")) return "#38BDF8";
  return "#94A3B8";
}

function signalTone(signal: string): string {
  const s = signal.toUpperCase();
  if (s === "PWR") return "text-[#EF4444]";
  if (s === "GND") return "text-[#868E9C]";
  if (s === "PWM") return "text-[#F59E0B]";
  if (s === "I2C" || s === "UART" || s === "SPI") return "text-[#00D4FF]";
  return "text-[#10B981]";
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
    budgetTier,
    setBudgetTier,
    blueprint,
    setBlueprint,
    blueprintSourceTag,
    rejectionReason,
    setRejectionReason,
    resolvedHazardIds,
    toggleHazardResolved,
    completedStepIds,
    toggleStepCompleted,
    currentRiskScore,
    unresolvedCriticalCount,
    clearedForPowerOn,
    setActiveTab,
    setSoloInspectPart,
    apiStatus,
    userApiKey,
  } = useWorkbench();

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<{
    fileName: string;
    mimeType: string;
    dataBase64: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const circuitSvgRef = useRef<SVGSVGElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg("Attachment exceeds 8 MB limit.");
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
    async (
      promptText: string,
      mcuChoice: ArchitectMcuChoice,
      tier: BudgetTier
    ) => {
      const trimmed = promptText.trim();
      if (!trimmed) {
        setErrorMsg("Describe your hardware idea first.");
        return;
      }
      setErrorMsg(null);
      setRejectionReason(null);

      // Check localStorage project cache first (0 API calls)
      if (!attachment) {
        const cacheKey = makeBlueprintCacheKey(trimmed, mcuChoice, tier);
        const cached = getCachedBlueprint(cacheKey);
        if (cached) {
          setBlueprint(cached, "Cached locally · 0 API calls");
          setSubTab("audit");
          return;
        }
      }

      setLoading(true);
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
          body: JSON.stringify({
            description: trimmed,
            targetMcu: mcuChoice,
            budgetTier: tier,
            attachment: attachment || undefined,
          }),
        });

        const data = (await res.json()) as {
          blueprint?: ArchitectBlueprint;
          model?: string;
          usedFallback?: boolean;
          error?: string;
        };

        if (!res.ok || !data.blueprint) {
          setErrorMsg(data.error || "Pre-Build Audit failed.");
          return;
        }

        if (!data.blueprint.is_valid_hardware_request) {
          setRejectionReason(
            data.blueprint.rejection_reason ||
              "This prompt does not describe a valid robotics or embedded hardware project."
          );
          return;
        }

        if (!attachment) {
          const cacheKey = makeBlueprintCacheKey(trimmed, mcuChoice, tier);
          saveCachedBlueprint(cacheKey, data.blueprint);
        }

        const label = `Gemini · ${data.model || "2.5-flash"}${
          data.usedFallback ? " (fallback)" : ""
        }`;
        setBlueprint(data.blueprint, label);
        setSubTab("audit");
      } catch {
        setErrorMsg("Network error reaching /api/architect.");
      } finally {
        setLoading(false);
      }
    },
    [attachment, setBlueprint, setRejectionReason, setSubTab, userApiKey]
  );

  const handleRunAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeAudit(description, targetMcuChoice, budgetTier);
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
    setTimeout(() => setDownloadNote(null), 2400);
  };

  const handleDownloadSvg = () => {
    if (!circuitSvgRef.current) return;
    const xml = new XMLSerializer().serializeToString(circuitSvgRef.current);
    const slug = blueprint.project_title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_");
    triggerBlobDownload(xml, `${slug}_circuit.svg`, "image/svg+xml;charset=utf-8");
    flashNote(`Saved ${slug}_circuit.svg`);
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
    flashNote(`Saved ${filename}`);
  };

  const handleDownloadBom = () => {
    exportBomCsv(blueprint);
    flashNote("Exported BOM (.csv with PKR & USD)");
  };

  const totalPkr = blueprint.bom.reduce((s, b) => s + b.estimated_cost_pkr, 0);
  const totalUsd = blueprint.bom.reduce((s, b) => s + b.estimated_cost_usd, 0);

  const SUB_TABS: { id: ArchitectSubTab; label: string; count: number }[] = [
    { id: "audit", label: "Safety Audit", count: blueprint.hazards.length },
    { id: "circuit", label: "Circuit Map", count: blueprint.wiring_svg_connections.length },
    { id: "pinout", label: "Pinout Table", count: blueprint.pinout_matrix.length },
    { id: "bom", label: "BOM & Power", count: blueprint.bom.length },
    { id: "firmware", label: "Firmware", count: blueprint.bringup_checklist.length },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-6">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* LEFT COLUMN (360px): Idea Input & 5 Zero-API Presets */}
        <aside className="space-y-5">
          <form onSubmit={handleRunAudit} className="panel space-y-4 p-5">
            <div>
              <span className="label-mono">Idea-to-Blueprint</span>
              <h2 className="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-[#F4F6F9]">
                Pre-Build Architect
              </h2>
            </div>

            <div>
              <label htmlFor="project-desc" className="label-mono mb-1.5 block">
                Plain-English Idea
              </label>
              <textarea
                id="project-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder='e.g., "Automatic plant watering system with soil sensor and pump"'
                className="input-clean w-full resize-y px-3 py-2.5 text-[13px] leading-relaxed"
              />
            </div>

            <div>
              <label htmlFor="mcu-select" className="label-mono mb-1.5 block">
                Target MCU
              </label>
              <select
                id="mcu-select"
                value={targetMcuChoice}
                onChange={(e) =>
                  setTargetMcuChoice(e.target.value as ArchitectMcuChoice)
                }
                className="input-clean h-9 w-full px-3 text-[13px]"
              >
                {MCU_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value} className="bg-[#0E1015]">
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="label-mono mb-1.5 block">Budget Tier</span>
              <div
                role="group"
                aria-label="Budget tier"
                className="grid grid-cols-3 gap-1 rounded-md border border-white/[0.08] bg-[#090A0D] p-1"
              >
                {BUDGET_TIERS.map((tier) => {
                  const active = budgetTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setBudgetTier(tier)}
                      className={`cursor-pointer truncate rounded px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
                        active
                          ? "bg-[#151821] text-[#F4F6F9] ring-1 ring-white/15"
                          : "text-[#868E9C] hover:text-[#F4F6F9]"
                      }`}
                    >
                      {tier.replace("Student ", "")}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              {attachment ? (
                <div className="flex items-center justify-between gap-2 rounded-md border border-white/[0.12] bg-[#151821] px-3 py-2">
                  <span className="truncate font-mono text-[11px] text-[#00D4FF]">
                    {attachment.fileName}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachment(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="cursor-pointer text-[#868E9C] hover:text-[#EF4444]"
                    aria-label="Remove attachment"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.7} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-secondary w-full border-dashed text-[12px] text-[#868E9C]"
                >
                  <FileUp className="h-3.5 w-3.5" strokeWidth={1.7} />
                  Attach datasheet / photo (optional)
                </button>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Blueprint...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Generate Blueprint
                </>
              )}
            </button>

            {apiStatus && !apiStatus.configured && !userApiKey && (
              <p className="text-[11.5px] leading-relaxed text-[#868E9C]">
                The 5 presets below load instantly with 0 API calls. For custom
                prompts, set <code className="font-mono text-[#F4F6F9]">GEMINI_API_KEY</code> or
                add a free key via the top-bar <strong className="text-[#F4F6F9]">API</strong> button.
              </p>
            )}

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-md border border-[#EF4444]/30 bg-[#EF4444]/[0.06] p-3 text-[12px] text-[#FCA5A5]">
                <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" strokeWidth={1.7} />
                <span>{errorMsg}</span>
              </div>
            )}
          </form>

          {/* 5 Zero-API Instant Presets */}
          <div className="panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="label-mono">Zero-API Presets</span>
              <span className="font-mono text-[10px] text-[#10B981]">
                0 API CALLS
              </span>
            </div>
            <div className="space-y-1.5">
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
                    className={`w-full cursor-pointer rounded-md border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? "border-[#00D4FF]/45 bg-[#151821]"
                        : "border-white/[0.06] bg-transparent hover:border-white/[0.14] hover:bg-white/[0.02]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-[#00D4FF]">
                        {preset.mcu}
                      </span>
                      {active && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#00D4FF]" />
                      )}
                    </div>
                    <p className="mt-0.5 text-[12.5px] font-medium leading-snug text-[#F4F6F9]">
                      {preset.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* RIGHT COLUMN: Blueprint Dashboard */}
        <section className="min-w-0 space-y-5">
          {rejectionReason && (
            <div className="panel flex items-start gap-3 border-[#F59E0B]/35 p-4">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" strokeWidth={1.7} />
              <div>
                <span className="label-mono text-[#F59E0B]">
                  Guardrail · Non-Hardware Prompt
                </span>
                <p className="mt-1 text-[13px] text-[#F4F6F9]">{rejectionReason}</p>
              </div>
            </div>
          )}

          {/* Project Title + Top-Right Download Kit & Load in 3D Bench */}
          <div className="panel p-5">
            <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#868E9C]">
                  <span className="text-[#00D4FF]">{blueprint.recommended_mcu}</span>
                  <span>·</span>
                  <span>{blueprintSourceTag}</span>
                  <span>·</span>
                  <span className="tabular text-[#F4F6F9]">
                    PKR {totalPkr.toLocaleString()} (${totalUsd.toFixed(2)})
                  </span>
                </div>
                <h1 className="mt-1.5 text-[22px] font-semibold tracking-[-0.025em] text-[#F4F6F9]">
                  {blueprint.project_title}
                </h1>
                <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[#868E9C]">
                  {blueprint.summary}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSoloInspectPart(null);
                    setActiveTab("bench3d");
                  }}
                  className="btn-primary"
                >
                  <Box className="h-3.5 w-3.5" strokeWidth={1.8} />
                  Load in 3D Bench
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Download Kit Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3.5">
              <span className="label-mono">Download Kit</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="btn-secondary h-8 px-2.5 text-[12px]"
                >
                  <ImageIcon className="h-3.5 w-3.5 text-[#868E9C]" strokeWidth={1.7} />
                  Diagram .PNG
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  className="btn-secondary h-8 px-2.5 text-[12px]"
                >
                  <Download className="h-3.5 w-3.5 text-[#868E9C]" strokeWidth={1.7} />
                  Diagram .SVG
                </button>
                <button
                  type="button"
                  onClick={handleDownloadFirmware}
                  className="btn-secondary h-8 px-2.5 text-[12px]"
                >
                  <Code2 className="h-3.5 w-3.5 text-[#868E9C]" strokeWidth={1.7} />
                  Code ({blueprint.firmware_filename.endsWith(".c") ? ".c" : ".ino"})
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBom}
                  className="btn-secondary h-8 px-2.5 text-[12px]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#868E9C]" strokeWidth={1.7} />
                  BOM .CSV
                </button>
              </div>
            </div>
            {downloadNote && (
              <p className="mt-2 font-mono text-[11px] text-[#10B981]">
                {downloadNote}
              </p>
            )}
          </div>

          {/* Persistent Risk Meter */}
          <RiskMeter
            score={currentRiskScore}
            unresolvedCritical={unresolvedCriticalCount}
            cleared={clearedForPowerOn}
            totalHazards={blueprint.hazards.length}
            resolvedHazards={resolvedHazardIds.length}
          />

          {/* Segmented Sub-Tabs */}
          <div className="panel overflow-hidden">
            <div
              role="tablist"
              aria-label="Architect output tabs"
              className="flex overflow-x-auto border-b border-white/[0.08] bg-[#090A0D] px-2"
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
                    className={`cursor-pointer whitespace-nowrap border-b-2 px-4 py-3 text-[12.5px] font-medium transition-colors ${
                      active
                        ? "border-[#00D4FF] text-[#F4F6F9]"
                        : "border-transparent text-[#868E9C] hover:text-[#F4F6F9]"
                    }`}
                  >
                    {t.label}
                    <span className="ml-1.5 font-mono text-[10.5px] text-[#64748B] tabular">
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-5">
              {/* SUB-TAB 1: SAFETY AUDIT */}
              {subTab === "audit" && (
                <div className="space-y-3">
                  {blueprint.hazards.map((h) => {
                    const resolved = resolvedHazardIds.includes(h.id);
                    const dotColor = resolved
                      ? "#10B981"
                      : h.severity === "critical"
                        ? "#EF4444"
                        : h.severity === "warning"
                          ? "#F59E0B"
                          : "#00D4FF";
                    const Icon =
                      h.severity === "critical"
                        ? AlertOctagon
                        : h.severity === "warning"
                          ? AlertTriangle
                          : Info;

                    return (
                      <div
                        key={h.id}
                        className="rounded-md border border-white/[0.08] bg-[#090A0D] p-4"
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div className="flex items-start gap-3">
                            <Icon
                              className="mt-0.5 h-4 w-4 shrink-0"
                              style={{ color: dotColor }}
                              strokeWidth={1.7}
                            />
                            <div>
                              <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                                <span
                                  className="inline-flex items-center gap-1.5 uppercase"
                                  style={{ color: dotColor }}
                                >
                                  <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{ backgroundColor: dotColor }}
                                  />
                                  {resolved ? "Addressed" : h.severity}
                                </span>
                                <span className="text-white/20">·</span>
                                <span className="text-[#868E9C]">{h.category}</span>
                                <span className="text-white/20">·</span>
                                <span className="text-[#868E9C] tabular">
                                  +{h.riskPoints} risk
                                </span>
                              </div>

                              <h3
                                className={`mt-1 text-[14px] font-medium ${
                                  resolved
                                    ? "text-[#868E9C] line-through"
                                    : "text-[#F4F6F9]"
                                }`}
                              >
                                {h.title}
                              </h3>
                              <p className="mt-1 text-[12.5px] leading-relaxed text-[#868E9C]">
                                {h.description}
                              </p>
                              <div className="mt-2.5 rounded border border-white/[0.06] bg-[#0E1015] px-3 py-2 text-[12px]">
                                <span className="mr-1.5 font-mono text-[11px] text-[#00D4FF]">
                                  FIX:
                                </span>
                                <span className="text-[#E2E8F0]">{h.fix}</span>
                              </div>
                              <p className="mt-2 font-mono text-[11px] text-[#868E9C]">
                                Pins: {h.affectedPins}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleHazardResolved(h.id)}
                            className={`btn-secondary shrink-0 h-8 px-3 text-[12px] ${
                              resolved ? "border-[#10B981]/40 text-[#10B981]" : ""
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                            {resolved ? "Resolved" : "Mark Addressed"}
                          </button>
                        </div>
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
                <div className="overflow-x-auto rounded-md border border-white/[0.08]">
                  <table className="w-full min-w-[660px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/[0.08] bg-[#090A0D]">
                        <th className="label-mono px-3.5 py-2.5">Component Pin</th>
                        <th className="label-mono px-3.5 py-2.5">MCU Pin</th>
                        <th className="label-mono px-3.5 py-2.5">Wire</th>
                        <th className="label-mono px-3.5 py-2.5">Voltage</th>
                        <th className="label-mono px-3.5 py-2.5">Signal</th>
                        <th className="label-mono px-3.5 py-2.5">Safety Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-[12px]">
                      {blueprint.pinout_matrix.map((row, idx) => (
                        <tr
                          key={`${row.componentPin}-${idx}`}
                          className="hover:bg-white/[0.02]"
                        >
                          <td className="px-3.5 py-2.5 font-mono font-medium text-[#F4F6F9]">
                            {row.componentPin}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono font-medium text-[#00D4FF]">
                            {row.mcuPin}
                          </td>
                          <td className="px-3.5 py-2.5 text-[#E2E8F0]">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                                style={{ backgroundColor: wireSwatch(row.wireColor) }}
                              />
                              {row.wireColor}
                            </span>
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-[#F4F6F9] tabular">
                            {row.voltage}
                          </td>
                          <td
                            className={`px-3.5 py-2.5 font-mono text-[11px] uppercase ${signalTone(
                              row.signalType
                            )}`}
                          >
                            {row.signalType}
                          </td>
                          <td className="px-3.5 py-2.5 text-[#868E9C]">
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
                <div className="space-y-6">
                  {/* Power & Battery Runtime */}
                  <div className="rounded-md border border-white/[0.08] bg-[#090A0D] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="label-mono inline-flex items-center gap-2 text-[#F4F6F9]">
                        <BatteryCharging className="h-3.5 w-3.5 text-[#00D4FF]" strokeWidth={1.7} />
                        Power Budget &amp; Battery Runtime
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#868E9C]">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: blueprint.power_budget.usb_safe
                              ? "#10B981"
                              : "#F59E0B",
                          }}
                        />
                        {blueprint.power_budget.usb_safe
                          ? "USB 500mA Safe"
                          : "External Supply Required"}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="panel-inset px-3 py-2.5">
                        <span className="label-mono block text-[10px]">Idle Draw</span>
                        <span className="mt-1 block font-mono text-[16px] font-semibold text-[#F4F6F9] tabular">
                          {blueprint.power_budget.total_ma_idle} mA
                        </span>
                      </div>
                      <div className="panel-inset px-3 py-2.5">
                        <span className="label-mono block text-[10px]">Peak Load</span>
                        <span className="mt-1 block font-mono text-[16px] font-semibold text-[#00D4FF] tabular">
                          {blueprint.power_budget.total_ma_peak} mA
                        </span>
                      </div>
                      <div className="panel-inset px-3 py-2.5">
                        <span className="label-mono block text-[10px]">Est. Runtime</span>
                        <span className="mt-1 block font-mono text-[16px] font-semibold text-[#10B981] tabular">
                          ~{blueprint.power_budget.estimated_runtime_hours} h
                        </span>
                      </div>
                      <div className="panel-inset px-3 py-2.5">
                        <span className="label-mono block text-[10px]">Recommended Supply</span>
                        <span className="mt-1 block truncate text-[12px] font-medium text-[#F4F6F9]">
                          {blueprint.power_budget.recommended_battery}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bill of Materials */}
                  <div>
                    <div className="mb-2.5 flex items-center justify-between">
                      <h3 className="label-mono text-[#F4F6F9]">
                        Bill of Materials (PKR &amp; USD)
                      </h3>
                      <span className="font-mono text-[11.5px] text-[#00D4FF] tabular">
                        Total: PKR {totalPkr.toLocaleString()} · ${totalUsd.toFixed(2)}
                      </span>
                    </div>
                    <div className="overflow-x-auto rounded-md border border-white/[0.08]">
                      <table className="w-full min-w-[660px] border-collapse text-left">
                        <thead>
                          <tr className="border-b border-white/[0.08] bg-[#090A0D]">
                            <th className="label-mono px-3 py-2.5">Component</th>
                            <th className="label-mono px-3 py-2.5">Qty</th>
                            <th className="label-mono px-3 py-2.5">Load</th>
                            <th className="label-mono px-3 py-2.5">PKR</th>
                            <th className="label-mono px-3 py-2.5">USD</th>
                            <th className="label-mono px-3 py-2.5">Purpose</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06] text-[12px]">
                          {blueprint.bom.map((item, idx) => (
                            <tr
                              key={`${item.part}-${idx}`}
                              className="hover:bg-white/[0.02]"
                            >
                              <td className="px-3 py-2.5 font-medium text-[#F4F6F9]">
                                {item.part}
                                <span className="block font-mono text-[10.5px] text-[#868E9C]">
                                  {item.spec}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[#00D4FF]">
                                {item.quantity}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[#F4F6F9] tabular">
                                {item.current_ma} mA
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[#F4F6F9] tabular">
                                {item.estimated_cost_pkr.toLocaleString()}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[#868E9C] tabular">
                                ${item.estimated_cost_usd.toFixed(2)}
                              </td>
                              <td className="px-3 py-2.5 text-[#868E9C]">
                                {item.purpose}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mermaid Block Diagram */}
                  <div>
                    <h3 className="label-mono mb-2.5 text-[#F4F6F9]">
                      System Wiring Block Diagram
                    </h3>
                    <MermaidDiagram chart={blueprint.mermaid_diagram} />
                  </div>
                </div>
              )}

              {/* SUB-TAB 5: FIRMWARE & CHECKLIST */}
              {subTab === "firmware" && (
                <div className="space-y-6">
                  <div>
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[12px] font-medium text-[#00D4FF]">
                        {blueprint.firmware_filename ||
                          blueprint.starter_firmware.filename}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCopyFirmware}
                          className="btn-secondary h-8 px-3 text-[11.5px]"
                        >
                          {copiedCode ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#10B981]" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" strokeWidth={1.7} />
                              Copy
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadFirmware}
                          className="btn-secondary h-8 px-3 text-[11.5px]"
                        >
                          <Download className="h-3.5 w-3.5" strokeWidth={1.7} />
                          Download
                        </button>
                      </div>
                    </div>
                    <pre className="overflow-x-auto rounded-md border border-white/[0.08] bg-[#07080A] p-4 font-mono text-[12px] leading-relaxed text-[#E2E8F0]">
                      <code>
                        {blueprint.starter_code || blueprint.starter_firmware.code}
                      </code>
                    </pre>
                  </div>

                  <div>
                    <div className="mb-2.5 flex items-center justify-between">
                      <h3 className="label-mono inline-flex items-center gap-2 text-[#F4F6F9]">
                        <ClipboardList className="h-3.5 w-3.5 text-[#00D4FF]" strokeWidth={1.7} />
                        Ordered Bring-Up Checklist
                      </h3>
                      <span className="font-mono text-[11px] text-[#868E9C] tabular">
                        {completedStepIds.length}/{blueprint.bringup_checklist.length} done
                      </span>
                    </div>
                    <div className="space-y-2">
                      {blueprint.bringup_checklist
                        .slice()
                        .sort((a, b) => a.order - b.order)
                        .map((step) => {
                          const done = completedStepIds.includes(step.id);
                          return (
                            <label
                              key={step.id}
                              className="flex cursor-pointer items-start gap-3 rounded-md border border-white/[0.08] bg-[#090A0D] p-3.5 transition-colors hover:border-white/[0.15]"
                            >
                              <input
                                type="checkbox"
                                checked={done}
                                onChange={() => toggleStepCompleted(step.id)}
                                className="mt-1 h-4 w-4 cursor-pointer accent-[#00D4FF]"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                                  <span className="text-[#00D4FF]">
                                    {String(step.order).padStart(2, "0")}
                                  </span>
                                  <span className="rounded border border-white/[0.08] bg-[#151821] px-1.5 py-0.5 text-[9.5px] text-[#868E9C]">
                                    {step.powerState.replace("_", " ")}
                                  </span>
                                </div>
                                <p
                                  className={`mt-1 text-[13px] font-medium ${
                                    done
                                      ? "text-[#868E9C] line-through"
                                      : "text-[#F4F6F9]"
                                  }`}
                                >
                                  {step.title}
                                </p>
                                <p className="mt-0.5 text-[12px] text-[#868E9C]">
                                  {step.instruction}
                                </p>
                                <p className="mt-1 font-mono text-[11px] text-[#10B981]">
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
            </div>
          </div>

          {/* Hidden SVG mount so PNG/SVG export always works from any sub-tab */}
          {subTab !== "circuit" && (
            <div className="sr-only" aria-hidden="true">
              <CircuitMapSvg blueprint={blueprint} svgRef={circuitSvgRef} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
