"use client";

import React, { useEffect, useId, useState } from "react";
import { AlertTriangle, Check, Copy } from "lucide-react";

interface MermaidDiagramProps {
  chart: string;
}

export function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const uid = useId().replace(/:/g, "");
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const cleaned = chart
      .replace(/^```(?:mermaid)?\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    if (!cleaned) {
      queueMicrotask(() => {
        if (!cancelled) {
          setSvg("");
          setError("No wiring diagram source returned.");
        }
      });
      return () => {
        cancelled = true;
      };
    }

    (async () => {
      try {
        const mermaidMod = await import("mermaid");
        const mermaid = mermaidMod.default;
        mermaid.initialize({
          startOnLoad: false,
          theme: "base",
          securityLevel: "strict",
          fontFamily: "JetBrains Mono, monospace",
          themeVariables: {
            background: "#090A0D",
            primaryColor: "#151821",
            primaryTextColor: "#F4F6F9",
            primaryBorderColor: "#00D4FF",
            lineColor: "#64748B",
            secondaryColor: "#0E1015",
            tertiaryColor: "#1B1F2B",
            edgeLabelBackground: "#090A0D",
            fontSize: "12px",
          },
        });
        const renderId = `pinwise-mmd-${uid}-${Date.now()}`;
        const result = await mermaid.render(renderId, cleaned);
        if (!cancelled) {
          setSvg(result.svg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setSvg("");
          setError(
            err instanceof Error
              ? err.message
              : "Could not render Mermaid flowchart syntax."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chart, uid]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(chart);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  if (error) {
    return (
      <div className="rounded-md border border-white/[0.1] bg-[#090A0D] p-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#F59E0B]">
            <AlertTriangle className="h-4 w-4" strokeWidth={1.7} />
            <span className="label-mono text-[#F59E0B]">
              Mermaid fallback — raw diagram source
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="btn-secondary h-8 px-2.5 text-[11.5px]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#10B981]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? "Copied" : "Copy Source"}
          </button>
        </div>
        <p className="mb-2 text-[12px] text-[#868E9C]">{error}</p>
        <pre className="overflow-x-auto rounded border border-white/[0.08] bg-[#07080A] p-3 font-mono text-[11.5px] leading-relaxed text-[#E2E8F0]">
          {chart}
        </pre>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-white/[0.08] bg-[#090A0D] p-4">
      {svg ? (
        <div
          className="mermaid-host min-w-[520px]"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="flex h-44 items-center justify-center">
          <span className="label-mono">Rendering block diagram...</span>
        </div>
      )}
    </div>
  );
}
