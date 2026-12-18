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
            background: "#060709",
            primaryColor: "#12151B",
            primaryTextColor: "#F5F6F8",
            primaryBorderColor: "#E2A15F",
            lineColor: "#6B7280",
            secondaryColor: "#0C0E12",
            tertiaryColor: "#171B23",
            edgeLabelBackground: "#060709",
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
      <div className="rounded-xl border border-white/[0.08] bg-[#0A0C10] p-4">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#F5F6F8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E2A15F]" />
            Raw block diagram source
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="btn-ghost h-7 px-2 text-[11.5px]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#34D399]" strokeWidth={1.5} />
            ) : (
              <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            {copied ? "Copied" : "Copy Source"}
          </button>
        </div>
        <p className="mb-2 text-[12px] text-[#8E95A2]">{error}</p>
        <pre className="overflow-x-auto rounded-lg border border-white/[0.07] bg-[#060709] p-3 font-mono text-[11.5px] leading-relaxed text-[#E4E7EC]">
          {chart}
        </pre>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-white/[0.07] bg-[#060709] p-4">
      {svg ? (
        <div
          className="mermaid-host min-w-[520px]"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="flex h-40 items-center justify-center text-[12.5px] text-[#525866]">
          Rendering system block diagram...
        </div>
      )}
    </div>
  );
}
