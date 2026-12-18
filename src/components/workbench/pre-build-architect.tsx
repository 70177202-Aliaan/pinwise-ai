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
  Layers,
  Loader2,
  Paperclip,
  X,
} from "lucide-react";
import { FEATURED_PRESETS } from "@/lib/presets";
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
  BuildOutputTab,
  TargetMcu,
} from "@/lib/types";
import { TiltSurface } from "@/components/ui/tilt-surface";
import { CircuitMapSvg } from "./circuit-map-svg";
import { MermaidDiagram } from "./mermaid-diagram";

const HardwareBanner3D = dynamic(
  () =>
    import("@/components/three/hardware-banner-3d").then((mod) => ({
      default: mod.HardwareBanner3D,
    })),
  { ssr: false }
);

const MCU_OPTIONS: { value: ArchitectMcuChoice; label: string }[] = [
  { value: "Auto", label: "Auto Board" },
  { value: "ESP32", label: "ESP32" },
  { value: "Arduino Uno", label: "Arduino Uno" },
  { value: "STM32", label: "STM32" },
  { value: "Raspberry Pi Pico", label: "Pi Pico" },
];

const SWAP_BOARDS: { id: TargetMcu; label: string }[] = [
  { id: "ESP32", label: "ESP32" },
  { id: "Arduino Uno", label: "Arduino" },
  { id: "STM32", label: "STM32" },
  { id: "Raspberry Pi Pico", label: "Pico" },
];

function wireDotColor(colorName: string, signalType: string): string {
  const c = colorName.toLowerCase();
  if (signalType === "GND" || c.includes("black")) return "#525A6B";
  if (c.includes("rose") || c.includes("red")) return "#FDA4AF";
  if (c.includes("silver") || c.includes("blue")) return "#C4D5F2";
  if (c.includes("white")) return "#F4F6FA";
  return "#8D95A5";
}

export function PreBuildArchitect() {
  const {
    buildOutputTab,
    setBuildOutputTab,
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
    explodedView,
    setExplodedView,
    highlightedPinIdx,
    setHighlightedPinIdx,
    swapBoard,
    userApiKey,
  } = useWorkbench();

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const [showFlowchart, setShowFlowchart] = useState(false);
  const [attachment, setAttachment] = useState<{
    fileName: string;
    mimeType: string;
    dataBase64: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const circuitSvgRef = useRef<SVGSVGElement | null>(null);
  const exportSvgRef = useRef<SVGSVGElement | null>(null);
  const downloadMenuRef = useRef<HTMLDivElement | null>(null);
  const stageScrollRef = useRef<number>(0);

  // Smooth scroll-to-fly-through swoop on Build page
  useEffect(() => {
    const onScroll = () => {
      stageScrollRef.current = Math.max(0, Math.min(1, window.scrollY / 420));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!downloadOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (
        downloadMenuRef.current &&
        !downloadMenuRef.current.contains(e.target as Node)
      ) {
        setDownloadOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDownloadOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [downloadOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg("Please choose a file smaller than 8 MB.");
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

  const executeBuild = useCallback(
    async (promptText: string, mcuChoice: ArchitectMcuChoice) => {
      const trimmed = promptText.trim();
      if (!trimmed) {
        setErrorMsg("Type what you want to build first, or click a sample below.");
        return;
      }
      setErrorMsg(null);
      setRejectionReason(null);

      const defaultTier = "Student Low-Cost";
      if (!attachment) {
        const cacheKey = makeBlueprintCacheKey(trimmed, mcuChoice, defaultTier);
        const cached = getCachedBlueprint(cacheKey);
        if (cached) {
          setBlueprint(cached, "Saved locally");
          setBuildOutputTab("wiring");
          return;
        }
      }

      setLoading(true);
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 45_000);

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

        // Always read raw text first before JSON.parse so non-JSON errors never crash UI
        const rawText = await res.text();
        let data: {
          blueprint?: ArchitectBlueprint;
          model_used?: string;
          model?: string;
          error?: string;
        } = {};
        try {
          data = JSON.parse(rawText);
        } catch {
          setErrorMsg(
            "Server returned an unexpected reply. Please click Build again or pick a sample below."
          );
          return;
        }

        if (!res.ok || !data.blueprint) {
          setErrorMsg(
            data.error ||
              "Could not build this circuit right now. Please try again or pick a sample."
          );
          return;
        }

        if (!data.blueprint.is_valid_hardware_request) {
          setRejectionReason(
            data.blueprint.rejection_reason ||
              "Please describe an electronics, sensor, or robotics project."
          );
          return;
        }

        if (!attachment) {
          const cacheKey = makeBlueprintCacheKey(trimmed, mcuChoice, defaultTier);
          saveCachedBlueprint(cacheKey, data.blueprint);
        }

        setBlueprint(
          data.blueprint,
          data.model_used || data.model || "Generated"
        );
        setBuildOutputTab("wiring");
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          setErrorMsg(
            "Building took longer than expected. Click Build again or load a sample project below."
          );
        } else {
          setErrorMsg(
            "Could not reach the builder service. Check your connection or try a sample below."
          );
        }
      } finally {
        window.clearTimeout(timeoutId);
        setLoading(false);
      }
    },
    [attachment, setBlueprint, setBuildOutputTab, setRejectionReason, userApiKey]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeBuild(description, targetMcuChoice);
  };

  const flashNote = (msg: string) => {
    setDownloadNote(msg);
    setDownloadOpen(false);
    setTimeout(() => setDownloadNote(null), 2400);
  };

  const getActiveSvg = () => circuitSvgRef.current || exportSvgRef.current;

  const handleDownloadSvg = () => {
    const svgEl = getActiveSvg();
    if (!svgEl) return;
    const xml = new XMLSerializer().serializeToString(svgEl);
    const slug = blueprint.project_title.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    triggerBlobDownload(xml, `${slug}_wiring.svg`, "image/svg+xml;charset=utf-8");
    flashNote(`Saved ${slug}_wiring.svg`);
  };

  const handleDownloadPng = () => {
    const svgEl = getActiveSvg();
    if (!svgEl) return;
    const slug = blueprint.project_title.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    exportSvgAsPng(svgEl, `${slug}_wiring.png`);
    flashNote(`Saved ${slug}_wiring.png`);
  };

  const handleDownloadCode = () => {
    const filename =
      blueprint.firmware_filename ||
      blueprint.starter_firmware?.filename ||
      "pinwise_code.ino";
    const code = blueprint.starter_code || blueprint.starter_firmware?.code || "";
    triggerBlobDownload(code, filename, "text/plain;charset=utf-8");
    flashNote(`Saved ${filename}`);
  };

  const handleDownloadCsv = () => {
    exportBomCsv(blueprint);
    flashNote("Saved parts list (.csv)");
  };

  const handleCopyCode = async () => {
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

  const totalPkr = blueprint.bom.reduce((s, b) => s + b.estimated_cost_pkr, 0);
  const totalUsd = blueprint.bom.reduce((s, b) => s + b.estimated_cost_usd, 0);

  const OUTPUT_TABS: { id: BuildOutputTab; label: string; count: number }[] = [
    { id: "wiring", label: "Wiring Diagram", count: blueprint.pinout_matrix.length },
    { id: "safety", label: "Safety Tips", count: blueprint.hazards.length },
    { id: "parts", label: "Parts List", count: blueprint.bom.length },
    { id: "code", label: "Code", count: blueprint.bringup_checklist.length },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pt-6 pb-16 sm:px-6">
      {/* 1. FRONT-AND-CENTER PROMPT BAR + 3 TINY SAMPLE PILLS */}
      <section className="mx-auto max-w-3xl">
        <form
          onSubmit={handleSubmit}
          className="machined p-2.5 sm:p-3"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <input
              id="project-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What do you want to build? (e.g. RFID door lock, plant waterer, gas alarm...)"
              className="h-10 min-w-0 flex-1 bg-transparent px-2 text-[14px] text-[#F4F6FA] placeholder:text-[#525A6B] focus:outline-none"
            />

            <div className="flex shrink-0 items-center justify-between gap-1.5 border-t border-white/[0.06] pt-2 sm:justify-end sm:border-t-0 sm:pt-0">
              <select
                id="mcu-select"
                aria-label="Board choice"
                value={targetMcuChoice}
                onChange={(e) =>
                  setTargetMcuChoice(e.target.value as ArchitectMcuChoice)
                }
                className="h-9 cursor-pointer rounded-lg border border-white/[0.08] bg-[#07090D] px-2.5 text-[12.5px] text-[#8D95A5] focus:border-[#C4D5F2]/45 focus:text-[#F4F6FA] focus:outline-none"
              >
                {MCU_OPTIONS.map((o) => (
                  <option
                    key={o.value}
                    value={o.value}
                    className="bg-[#0B0D12] text-[#F4F6FA]"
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
                className="btn-icon h-9 w-9 shrink-0"
                title="Attach photo or datasheet"
                aria-label="Attach photo or datasheet"
              >
                <Paperclip className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary h-9 px-4 text-[13px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.6} />
                    Building
                  </>
                ) : (
                  <>
                    Build
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </>
                )}
              </button>
            </div>
          </div>

          {attachment && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-white/[0.08] bg-[#07090D] px-2.5 py-1.5">
              <span className="truncate font-mono text-[11.5px] text-[#C4D5F2]">
                {attachment.fileName}
              </span>
              <button
                type="button"
                onClick={() => {
                  setAttachment(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="cursor-pointer text-[#8D95A5] hover:text-[#F4F6FA]"
                aria-label="Remove attached file"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>
          )}
        </form>

        {/* 3 Tiny Quiet Sample Pills directly beneath */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-[12px]">
          <span className="text-[#525A6B]">Try a sample:</span>
          {FEATURED_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  loadPreset(preset.id);
                  setErrorMsg(null);
                  setRejectionReason(null);
                }}
                className={`cursor-pointer rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                  active
                    ? "border-[#C4D5F2]/40 bg-[#11141C] text-[#F4F6FA]"
                    : "border-white/[0.08] bg-[#0B0D12] text-[#8D95A5] hover:border-white/[0.16] hover:text-[#F4F6FA]"
                }`}
              >
                {preset.shortTag}
              </button>
            );
          })}
        </div>

        {/* Quiet inline notice (zero red boxes) */}
        {errorMsg && (
          <p className="mt-3 flex items-center justify-center gap-2 text-center text-[12.5px] text-[#F4F6FA]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400/90" />
            <span>{errorMsg}</span>
          </p>
        )}
        {rejectionReason && (
          <p className="mt-3 flex items-center justify-center gap-2 text-center text-[12.5px] text-[#8D95A5]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white/70" />
            <span>{rejectionReason}</span>
          </p>
        )}
      </section>

      {/* 2. SCROLL-TO-FLY-THROUGH 3D STAGE (Explode View + Pin-to-3D Sync + 1-Click Board Switcher) */}
      <TiltSurface
        maxTiltDeg={1.1}
        className="machined relative h-[45vh] min-h-[290px] max-h-[440px] w-full overflow-hidden rounded-xl bg-[#07090D]"
      >
        <HardwareBanner3D
          components={blueprint.component_models}
          connections={blueprint.wiring_svg_connections}
          exploded={explodedView}
          highlightedConnectionIdx={highlightedPinIdx}
          scrollSwoopRef={stageScrollRef}
        />

        {/* Subtle bottom contrast fade so overlays stay sharp */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,9,13,0) 0%, rgba(7,9,13,0.92) 100%)",
          }}
        />

        {/* Top-Right Compact Download & 3D Bench Controls */}
        <div className="absolute top-3.5 right-3.5 z-20 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setExplodedView((v) => !v)}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-[12px] font-medium transition-colors ${
              explodedView
                ? "border-[#C4D5F2]/60 bg-[#151B27] text-[#F4F6FA]"
                : "border-white/[0.1] bg-[#0B0D12]/90 text-[#8D95A5] hover:border-white/[0.2] hover:text-[#F4F6FA]"
            }`}
          >
            <Layers className="h-3.5 w-3.5" strokeWidth={1.6} />
            {explodedView ? "Assemble" : "Explode View"}
          </button>

          <div ref={downloadMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setDownloadOpen((v) => !v)}
              className="btn-secondary h-8 bg-[#0B0D12]/90 px-3 text-[12px]"
              aria-expanded={downloadOpen}
            >
              Download
              <ChevronDown className="h-3.5 w-3.5 text-[#8D95A5]" strokeWidth={1.5} />
            </button>

            {downloadOpen && (
              <div className="machined absolute right-0 mt-1.5 w-48 overflow-hidden bg-[#0B0D12] py-1">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-[#F4F6FA] hover:bg-white/[0.05]"
                >
                  <ImageIcon className="h-3.5 w-3.5 text-[#8D95A5]" strokeWidth={1.5} />
                  Wiring Image (.PNG)
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-[#F4F6FA] hover:bg-white/[0.05]"
                >
                  <Download className="h-3.5 w-3.5 text-[#8D95A5]" strokeWidth={1.5} />
                  Schematic (.SVG)
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCode}
                  className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-[#F4F6FA] hover:bg-white/[0.05]"
                >
                  <Code2 className="h-3.5 w-3.5 text-[#8D95A5]" strokeWidth={1.5} />
                  Code ({blueprint.firmware_filename.endsWith(".c") ? ".c" : ".ino"})
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-[#F4F6FA] hover:bg-white/[0.05]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#8D95A5]" strokeWidth={1.5} />
                  Parts (.CSV)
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
            Open 3D Bench
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>

        {/* Bottom-Left Project Title + 1-Click Instant Board Switcher */}
        <div className="absolute right-4 bottom-4 left-4 z-10 flex flex-col justify-between gap-2.5 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display truncate text-[20px] font-semibold leading-tight text-[#F4F6FA] sm:text-[23px]">
                {blueprint.project_title}
              </h1>
              {/* Signature Feature #2: 1-Click Instant Board Switcher (0 API calls) */}
              <div
                role="group"
                aria-label="Swap board instantly"
                className="inline-flex items-center rounded-md border border-white/[0.1] bg-[#0B0D12]/90 p-0.5"
              >
                {SWAP_BOARDS.map((b) => {
                  const isCurrent = blueprint.recommended_mcu === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => swapBoard(b.id)}
                      className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        isCurrent
                          ? "bg-[#F4F6FA] text-[#050608]"
                          : "text-[#8D95A5] hover:text-[#F4F6FA]"
                      }`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#8D95A5]">
              <span className="font-mono tabular">
                {blueprint.power_budget.total_ma_peak} mA peak
              </span>
              <span className="text-white/20">·</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[#F4F6FA] tabular">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    unresolvedCriticalCount > 0
                      ? "bg-rose-400/90"
                      : "bg-emerald-300/90"
                  }`}
                />
                Safety {safetyScorePct}%
              </span>
              <span className="text-white/20">·</span>
              <span>{blueprint.summary}</span>
            </div>

            {downloadNote && (
              <p className="mt-1 text-[11.5px] text-emerald-300">
                {downloadNote}
              </p>
            )}
          </div>
        </div>
      </TiltSurface>

      {/* 3. CLEAN OUTPUT DOCK (Defaults to Wiring Diagram) */}
      <section className="space-y-6">
        <div
          role="tablist"
          aria-label="Project output views"
          className="flex overflow-x-auto border-b border-white/[0.07]"
        >
          {OUTPUT_TABS.map((t) => {
            const active = buildOutputTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setBuildOutputTab(t.id)}
                className={`relative cursor-pointer whitespace-nowrap px-4 py-3 text-[13.5px] font-medium transition-colors first:pl-0 ${
                  active
                    ? "text-[#F4F6FA]"
                    : "text-[#8D95A5] hover:text-[#F4F6FA]"
                }`}
              >
                {t.label}
                <span className="ml-1.5 font-mono text-[11px] text-[#525A6B] tabular">
                  {t.count}
                </span>
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#C4D5F2]" />
                )}
              </button>
            );
          })}
        </div>

        {/* TAB A: WIRING DIAGRAM (DEFAULT) + INTERACTIVE PIN-TO-3D TABLE */}
        {buildOutputTab === "wiring" && (
          <div className="space-y-7">
            <CircuitMapSvg
              blueprint={blueprint}
              svgRef={circuitSvgRef}
              highlightedIdx={highlightedPinIdx}
              onHoverIdx={setHighlightedPinIdx}
            />

            {/* Interactive Pin-to-Pin Table synced directly to 3D Stage */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-[16px] font-semibold text-[#F4F6FA]">
                  Pin-to-Pin Wiring Table
                </h2>
                <span className="text-[12px] text-[#8D95A5]">
                  Hover or tap a row to highlight that wire in 3D above
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-white/[0.07] bg-[#0B0D12]">
                <table className="w-full min-w-[600px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-[12px] font-medium text-[#525A6B]">
                      <th className="px-4 py-2.5">Part Pin</th>
                      <th className="px-4 py-2.5">Board Pin</th>
                      <th className="px-4 py-2.5">Voltage</th>
                      <th className="px-4 py-2.5">Quick Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-[13px]">
                    {blueprint.pinout_matrix.map((row, idx) => {
                      const isSelected = highlightedPinIdx === idx;
                      return (
                        <tr
                          key={`${row.componentPin}-${idx}`}
                          onMouseEnter={() => setHighlightedPinIdx(idx)}
                          onMouseLeave={() => setHighlightedPinIdx(null)}
                          onClick={() =>
                            setHighlightedPinIdx(isSelected ? null : idx)
                          }
                          className={`cursor-pointer transition-colors ${
                            isSelected ? "bg-[#151B27]" : "hover:bg-white/[0.025]"
                          }`}
                        >
                          <td className="px-4 py-3 font-mono text-[12.5px] font-medium text-[#F4F6FA]">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{
                                  backgroundColor: wireDotColor(
                                    row.wireColor,
                                    row.signalType
                                  ),
                                }}
                              />
                              {row.componentPin}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-[12.5px] text-[#C4D5F2]">
                            {row.mcuPin}
                          </td>
                          <td className="px-4 py-3 font-mono text-[12.5px] text-[#F4F6FA] tabular">
                            {row.voltage}
                          </td>
                          <td className="px-4 py-3 text-[12.5px] text-[#8D95A5]">
                            {row.safetyNote}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Optional Flow Diagram Toggle */}
            <div className="border-t border-white/[0.07] pt-4">
              <button
                type="button"
                onClick={() => setShowFlowchart((v) => !v)}
                className="btn-ghost h-8 px-2 text-[12.5px]"
              >
                {showFlowchart ? "Hide block flowchart" : "Show block flowchart"}
              </button>
              {showFlowchart && (
                <div className="mt-3">
                  <MermaidDiagram chart={blueprint.mermaid_diagram} />
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB B: SAFETY TIPS (Plain English, 1 short title + 1 plain fix) */}
        {buildOutputTab === "safety" && (
          <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
            {blueprint.hazards.map((h) => {
              const fixed = resolvedHazardIds.includes(h.id);
              const dotClass = fixed
                ? "bg-emerald-300/90"
                : h.severity === "critical"
                  ? "bg-rose-400/90"
                  : "bg-white/75";

              return (
                <div
                  key={h.id}
                  className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
                      <h3
                        className={`text-[14.5px] font-medium ${
                          fixed ? "text-[#525A6B] line-through" : "text-[#F4F6FA]"
                        }`}
                      >
                        {h.title}
                      </h3>
                      <span className="font-mono text-[11.5px] text-[#525A6B]">
                        {h.affectedPins}
                      </span>
                    </div>
                    <p className="pl-4 text-[13.5px] leading-relaxed text-[#8D95A5]">
                      {h.fix}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleHazardResolved(h.id)}
                    className={
                      fixed
                        ? "btn-ghost shrink-0 text-emerald-300"
                        : "btn-secondary h-8 shrink-0 px-3 text-[12px]"
                    }
                  >
                    {fixed ? (
                      <>
                        <Check className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Fixed
                      </>
                    ) : (
                      "Mark Fixed"
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB C: PARTS LIST */}
        {buildOutputTab === "parts" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 border-y border-white/[0.07] sm:grid-cols-4">
              {[
                { label: "Idle Current", value: `${blueprint.power_budget.total_ma_idle} mA` },
                { label: "Peak Current", value: `${blueprint.power_budget.total_ma_peak} mA` },
                {
                  label: "Est. Battery Life",
                  value: `~${blueprint.power_budget.estimated_runtime_hours} hrs`,
                },
                {
                  label: "Power Source",
                  value: blueprint.power_budget.recommended_battery,
                },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className={`py-4 ${idx > 0 ? "border-l border-white/[0.07] pl-4" : "pr-4"}`}
                >
                  <span className="block text-[11.5px] text-[#525A6B]">
                    {stat.label}
                  </span>
                  <span className="mt-1 block font-mono text-[13px] leading-snug font-medium text-[#F4F6FA] tabular">
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/[0.07] bg-[#0B0D12]">
              <table className="w-full min-w-[620px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/[0.07] text-[12px] font-medium text-[#525A6B]">
                    <th className="px-4 py-2.5">Part</th>
                    <th className="px-4 py-2.5">Qty</th>
                    <th className="px-4 py-2.5">Current</th>
                    <th className="px-4 py-2.5">Est. Price</th>
                    <th className="px-4 py-2.5">What It Does</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-[13px]">
                  {blueprint.bom.map((item, idx) => (
                    <tr key={`${item.part}-${idx}`} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-medium text-[#F4F6FA]">
                        {item.part}
                      </td>
                      <td className="px-4 py-3 font-mono text-[12.5px] text-[#8D95A5] tabular">
                        {item.quantity}
                      </td>
                      <td className="px-4 py-3 font-mono text-[12.5px] text-[#F4F6FA] tabular">
                        {item.current_ma} mA
                      </td>
                      <td className="px-4 py-3 font-mono text-[12.5px] text-[#C4D5F2] tabular">
                        PKR {item.estimated_cost_pkr.toLocaleString()}{" "}
                        <span className="text-[#525A6B]">
                          (${item.estimated_cost_usd.toFixed(2)})
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[12.5px] text-[#8D95A5]">
                        {item.purpose}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-white/[0.08] font-mono text-[12.5px]">
                    <td className="px-4 py-3 font-medium text-[#F4F6FA]" colSpan={3}>
                      Estimated Kit Total
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#F4F6FA] tabular" colSpan={2}>
                      PKR {totalPkr.toLocaleString()} (${totalUsd.toFixed(2)})
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* TAB D: CODE + SIMPLE SETUP CHECKLIST */}
        {buildOutputTab === "code" && (
          <div className="space-y-7">
            <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0D12]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-2.5">
                <span className="font-mono text-[12px] text-[#C4D5F2]">
                  {blueprint.firmware_filename || "main.ino"}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="btn-ghost h-7 px-2.5 text-[12px]"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" strokeWidth={1.6} />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCode}
                    className="btn-secondary h-7 px-2.5 text-[12px]"
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Download
                  </button>
                </div>
              </div>
              <pre className="overflow-x-auto bg-[#050608] p-4 font-mono text-[12.5px] leading-relaxed text-[#E4E7EC]">
                <code>
                  {blueprint.starter_firmware?.code || blueprint.starter_code}
                </code>
              </pre>
            </div>

            <div className="space-y-2.5">
              <h2 className="font-display text-[16px] font-semibold text-[#F4F6FA]">
                Power-On Checklist
              </h2>
              <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
                {blueprint.bringup_checklist.map((step) => {
                  const done = completedStepIds.includes(step.id);
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => toggleStepCompleted(step.id)}
                      className="flex w-full cursor-pointer items-start gap-3 py-3.5 text-left transition-colors hover:bg-white/[0.02]"
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done
                            ? "border-emerald-300/60 bg-emerald-300/15 text-emerald-300"
                            : "border-white/20"
                        }`}
                      >
                        {done && <Check className="h-3 w-3" strokeWidth={2} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[13.5px] font-medium ${
                            done ? "text-[#525A6B] line-through" : "text-[#F4F6FA]"
                          }`}
                        >
                          {step.order}. {step.title}
                        </p>
                        <p className="mt-0.5 text-[12.5px] text-[#8D95A5]">
                          {step.instruction}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Hidden offscreen SVG backup so PNG/SVG Download works from any output tab */}
      {buildOutputTab !== "wiring" && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -left-[9999px] top-0 w-[920px] opacity-0"
        >
          <CircuitMapSvg blueprint={blueprint} svgRef={exportSvgRef} />
        </div>
      )}
    </div>
  );
}
