"use client";

import React, { useState } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { getLibraryPart } from "@/lib/hardware-engine";
import type { ArchitectBlueprint, ComponentModelId } from "@/lib/types";

const MCU_SET = new Set<ComponentModelId>([
  "esp32",
  "stm32",
  "arduino",
  "rpi",
  "esp8266",
  "arduino_nano",
]);

function wireHex(colorName: string): string {
  const c = colorName.toLowerCase();
  if (c.includes("red") || c.includes("coral")) return "#E5534B";
  if (c.includes("black") || c.includes("brown")) return "#525866";
  if (c.includes("orange") || c.includes("yellow")) return "#E2A15F";
  if (c.includes("green")) return "#34D399";
  if (c.includes("blue") || c.includes("cyan")) return "#C8CFD8";
  return "#8E95A2";
}

interface CircuitMapSvgProps {
  blueprint: ArchitectBlueprint;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

export function CircuitMapSvg({ blueprint, svgRef }: CircuitMapSvgProps) {
  const [zoom, setZoom] = useState(1);
  const [hoveredWireId, setHoveredWireId] = useState<string | null>(null);

  const mcuId =
    blueprint.component_models.find((id) => MCU_SET.has(id)) ?? "esp32";
  const peripherals = blueprint.component_models.filter(
    (id) => id !== mcuId && id !== "breadboard"
  );
  const mcuSpec = getLibraryPart(mcuId);

  const pinAnchorMap = new Map<string, { x: number; y: number }>();

  const mcuPins = mcuSpec.pins;
  mcuPins.forEach((p, idx) => {
    const y = 114 + idx * Math.min(34, 290 / Math.max(1, mcuPins.length));
    pinAnchorMap.set(`${mcuId}:${p.id}`, { x: 246, y });
    pinAnchorMap.set(`${mcuId}:${p.label.toLowerCase()}`, { x: 246, y });
  });

  pinAnchorMap.set("breadboard:bus5v", { x: 368, y: 120 });
  pinAnchorMap.set("breadboard:busgnd", { x: 386, y: 388 });
  pinAnchorMap.set("breadboard:divin", { x: 500, y: 242 });
  pinAnchorMap.set("breadboard:divout", { x: 422, y: 242 });

  const periphSlots = peripherals.map((compId, idx) => {
    const spec = getLibraryPart(compId);
    const total = Math.max(1, peripherals.length);
    const boxH = Math.min(116, Math.floor(372 / total) - 14);
    const topY = 58 + idx * (boxH + 14);
    spec.pins.forEach((p, pIdx) => {
      const py =
        topY +
        38 +
        pIdx * Math.min(18, (boxH - 44) / Math.max(1, spec.pins.length));
      pinAnchorMap.set(`${compId}:${p.id}`, { x: 668, y: py });
      pinAnchorMap.set(`${compId}:${p.label.toLowerCase()}`, { x: 668, y: py });
    });
    return { compId, spec, topY, boxH };
  });

  const resolveAnchor = (
    comp: ComponentModelId,
    pin: string,
    fallbackSide: "left" | "right"
  ) => {
    const exact = pinAnchorMap.get(`${comp}:${pin}`);
    if (exact) return exact;
    const byLower = pinAnchorMap.get(`${comp}:${pin.toLowerCase()}`);
    if (byLower) return byLower;
    for (const [k, v] of pinAnchorMap.entries()) {
      if (
        k.startsWith(`${comp}:`) &&
        k.includes(pin.toLowerCase().slice(0, 3))
      ) {
        return v;
      }
    }
    if (comp === mcuId) return { x: 246, y: 230 };
    if (comp === "breadboard") return { x: 458, y: 242 };
    return fallbackSide === "left" ? { x: 246, y: 250 } : { x: 668, y: 250 };
  };

  const connections = blueprint.wiring_svg_connections;
  const hoveredConn = connections.find((c) => c.id === hoveredWireId) ?? null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12.5px] text-[#8E95A2]">
          Hover any routed wire to inspect voltage level, step order, and safety guidance.
        </p>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))
            }
            className="btn-icon h-7 w-7"
            aria-label="Zoom out circuit map"
          >
            <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <span className="w-11 text-center font-mono text-[11px] text-[#8E95A2] tabular">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))
            }
            className="btn-icon h-7 w-7"
            aria-label="Zoom in circuit map"
          >
            <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="btn-icon h-7 w-7"
            aria-label="Fit circuit map"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div className="relative overflow-auto rounded-xl border border-white/[0.07] bg-[#060709] p-3">
        <div
          style={{
            width: `${Math.round(zoom * 100)}%`,
            minWidth: 680,
            transition: "width 160ms ease",
          }}
        >
          <svg
            ref={svgRef}
            viewBox="0 0 920 500"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="block h-auto w-full"
          >
            <defs>
              <pattern
                id="cm-grid"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M20 0H0V20"
                  stroke="#FFFFFF"
                  strokeOpacity="0.03"
                  strokeWidth="0.8"
                />
              </pattern>
            </defs>
            <rect width="920" height="500" fill="#060709" />
            <rect width="920" height="500" fill="url(#cm-grid)" />

            <text
              x="32"
              y="34"
              fill="#F5F6F8"
              fontSize="11.5"
              fontFamily="monospace"
              fontWeight="600"
            >
              PINWISE SCHEMATIC · {blueprint.project_title.toUpperCase()} ({blueprint.recommended_mcu})
            </text>
            <text
              x="888"
              y="34"
              textAnchor="end"
              fill="#8E95A2"
              fontSize="10"
              fontFamily="monospace"
            >
              IDLE {blueprint.power_budget.total_ma_idle} mA · PEAK {blueprint.power_budget.total_ma_peak} mA
            </text>

            {/* Left: MCU Block */}
            <rect
              x="32"
              y="58"
              width="214"
              height="376"
              rx="8"
              fill="#0C0E12"
              stroke="#E2A15F"
              strokeOpacity="0.5"
              strokeWidth="1.2"
            />
            <rect x="46" y="72" width="186" height="28" rx="5" fill="#12151B" />
            <text
              x="139"
              y="90"
              textAnchor="middle"
              fill="#F5F6F8"
              fontSize="11"
              fontFamily="monospace"
              fontWeight="700"
            >
              {mcuSpec.name}
            </text>
            {mcuPins.map((p, idx) => {
              const y =
                114 + idx * Math.min(34, 290 / Math.max(1, mcuPins.length));
              return (
                <g key={p.id}>
                  <text
                    x="228"
                    y={y + 4}
                    textAnchor="end"
                    fill="#F5F6F8"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {p.label}
                  </text>
                  <text
                    x="52"
                    y={y + 4}
                    fill="#8E95A2"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {p.voltage}
                  </text>
                  <circle
                    cx="246"
                    cy={y}
                    r="4"
                    fill="#E2A15F"
                    stroke="#060709"
                    strokeWidth="1.4"
                  />
                </g>
              );
            })}

            {/* Center: Half Breadboard */}
            <rect
              x="344"
              y="72"
              width="230"
              height="352"
              rx="8"
              fill="#0C0E12"
              stroke="#FFFFFF"
              strokeOpacity="0.12"
              strokeWidth="1.1"
            />
            <text
              x="459"
              y="94"
              textAnchor="middle"
              fill="#8E95A2"
              fontSize="10"
              fontFamily="monospace"
            >
              400-PT BREADBOARD BUS
            </text>
            <line
              x1="368"
              y1="108"
              x2="368"
              y2="404"
              stroke="#E5534B"
              strokeWidth="2.0"
              strokeOpacity="0.85"
            />
            <line
              x1="386"
              y1="108"
              x2="386"
              y2="404"
              stroke="#8E95A2"
              strokeWidth="2.0"
              strokeOpacity="0.7"
            />
            <text
              x="368"
              y="418"
              textAnchor="middle"
              fill="#E5534B"
              fontSize="9.5"
              fontFamily="monospace"
            >
              +5V
            </text>
            <text
              x="386"
              y="418"
              textAnchor="middle"
              fill="#8E95A2"
              fontSize="9.5"
              fontFamily="monospace"
            >
              GND
            </text>

            {Array.from({ length: 12 }).map((_, r) => {
              const ry = 122 + r * 23;
              return (
                <g key={r}>
                  {[414, 428, 442, 476, 490, 504, 518, 532].map((rx) => (
                    <rect
                      key={rx}
                      x={rx}
                      y={ry}
                      width="6"
                      height="6"
                      rx="1"
                      fill="#060709"
                      stroke="#FFFFFF"
                      strokeOpacity="0.13"
                    />
                  ))}
                </g>
              );
            })}

            <rect
              x="412"
              y="226"
              width="102"
              height="32"
              rx="4"
              fill="#12151B"
              stroke="#E2A15F"
              strokeOpacity="0.5"
              strokeDasharray="3 2"
            />
            <text
              x="463"
              y="245"
              textAnchor="middle"
              fill="#E2A15F"
              fontSize="9.5"
              fontFamily="monospace"
            >
              1kΩ / 2kΩ DIV
            </text>
            <circle cx="422" cy="242" r="3.8" fill="#34D399" />
            <circle cx="500" cy="242" r="3.8" fill="#E5534B" />
            <circle cx="368" cy="120" r="3.8" fill="#E5534B" />
            <circle cx="386" cy="388" r="3.8" fill="#8E95A2" />

            {/* Right: Peripheral Modules */}
            {periphSlots.map(({ compId, spec, topY, boxH }) => (
              <g key={compId}>
                <rect
                  x="668"
                  y={topY}
                  width="220"
                  height={boxH}
                  rx="8"
                  fill="#0C0E12"
                  stroke="#FFFFFF"
                  strokeOpacity="0.12"
                  strokeWidth="1.1"
                />
                <text
                  x="684"
                  y={topY + 21}
                  fill="#F5F6F8"
                  fontSize="11"
                  fontFamily="monospace"
                  fontWeight="700"
                >
                  {spec.shortName}
                </text>
                <text
                  x="874"
                  y={topY + 21}
                  textAnchor="end"
                  fill="#E2A15F"
                  fontSize="9.5"
                  fontFamily="monospace"
                >
                  {spec.typicalCurrentMa > 0
                    ? `${spec.typicalCurrentMa}mA`
                    : spec.operatingVoltage.split(" ")[0]}
                </text>
                {spec.pins.map((p, pIdx) => {
                  const py =
                    topY +
                    38 +
                    pIdx *
                      Math.min(18, (boxH - 44) / Math.max(1, spec.pins.length));
                  return (
                    <g key={p.id}>
                      <circle
                        cx="668"
                        cy={py}
                        r="3.8"
                        fill="#E2A15F"
                        stroke="#060709"
                        strokeWidth="1.2"
                      />
                      <text
                        x="682"
                        y={py + 3.5}
                        fill="#8E95A2"
                        fontSize="9.5"
                        fontFamily="monospace"
                      >
                        {p.label} ({p.voltage})
                      </text>
                    </g>
                  );
                })}
              </g>
            ))}

            {/* Routed Interactive Wires */}
            {connections.map((conn, idx) => {
              const p1 = resolveAnchor(conn.fromComponent, conn.fromPin, "left");
              const p2 = resolveAnchor(conn.toComponent, conn.toPin, "right");
              const midX = (p1.x + p2.x) / 2;
              const bend = (idx % 2 === 0 ? -1 : 1) * (18 + (idx % 4) * 14);
              const d = `M ${p1.x} ${p1.y} C ${midX} ${p1.y + bend}, ${midX} ${p2.y - bend}, ${p2.x} ${p2.y}`;
              const active = hoveredWireId === conn.id;
              const stroke = wireHex(conn.wireColor);

              return (
                <g
                  key={conn.id}
                  onMouseEnter={() => setHoveredWireId(conn.id)}
                  onMouseLeave={() => setHoveredWireId(null)}
                  className="cursor-pointer"
                >
                  <path d={d} stroke="transparent" strokeWidth="14" fill="none" />
                  <path
                    d={d}
                    stroke={stroke}
                    strokeWidth={active ? 3.6 : 2.0}
                    strokeOpacity={hoveredWireId && !active ? 0.25 : 0.92}
                    strokeLinecap="round"
                    fill="none"
                  />
                  <circle cx={p1.x} cy={p1.y} r={active ? 4.6 : 2.9} fill={stroke} />
                  <circle cx={p2.x} cy={p2.y} r={active ? 4.6 : 2.9} fill={stroke} />
                </g>
              );
            })}

            <text
              x="32"
              y="476"
              fill="#525866"
              fontSize="9.5"
              fontFamily="monospace"
            >
              LEGEND: RED=5V/VBAT · COPPER=PWM/CTRL · TITANIUM=3.3V/I2C · SLATE=GND · GREEN=DIVIDED 3.3V
            </text>
          </svg>
        </div>

        {/* Hairline Hover Telemetry Strip */}
        <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-2.5 text-[12px]">
          {hoveredConn ? (
            <>
              <span className="font-mono text-[#E2A15F]">
                {String(hoveredConn.stepOrder).padStart(2, "0")} ·{" "}
                {hoveredConn.fromComponent.toUpperCase()}.{hoveredConn.fromPin} →{" "}
                {hoveredConn.toComponent.toUpperCase()}.{hoveredConn.toPin} (
                {hoveredConn.voltage} {hoveredConn.signalType})
              </span>
              <span className="truncate text-[#F5F6F8]">{hoveredConn.note}</span>
            </>
          ) : (
            <span className="text-[#8E95A2]">
              {connections.length} verified wire routes rendered
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
