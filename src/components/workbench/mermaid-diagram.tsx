"use client";

import React, { useEffect, useId, useState } from "react";
import { Check, Copy } from "lucide-react";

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
          setError("No block diagram text found.");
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
            background: "#050608",
            primaryColor: "#11141C",
            primaryTextColor: "#F4F6FA",
            primaryBorderColor: "#C4D5F2",
            lineColor: "#6B7280",
            secondaryColor: "#0B0D12",
            tertiaryColor: "#151923",
            edgeLabelBackground: "#050608",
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
              : "Could not render block diagram."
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
      <div className="rounded-xl border border-white/[0.08] bg-[#0B0D12] p-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#F4F6FA]">
            <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
            Block diagram source
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="btn-ghost h-7 px-2 text-[11.5px]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-300" strokeWidth={1.6} />
            ) : (
              <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
            )}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <pre className="overflow-x-auto rounded-lg border border-white/[0.07] bg-[#050608] p-3 font-mono text-[11.5px] leading-relaxed text-[#E4E7EC]">
          {chart}
        </pre>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-white/[0.07] bg-[#050608] p-4">
      {svg ? (
        <div
          className="mermaid-host min-w-[520px]"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="flex h-36 items-center justify-center text-[12.5px] text-[#525A6B]">
          Loading flow diagram...
        </div>
      )}
    </div>
  );
}
