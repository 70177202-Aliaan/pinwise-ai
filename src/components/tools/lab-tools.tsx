"use client";

import React, { useState } from "react";
import {
  calculateBatteryRuntime,
  calculateLedResistor,
  calculateVoltageDivider,
  formatOhms,
  type ResistorBandColor,
} from "@/lib/hardware-engine";

function ResistorSvg({
  bands,
  label,
}: {
  bands: [
    ResistorBandColor,
    ResistorBandColor,
    ResistorBandColor,
    ResistorBandColor,
  ];
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-lg border border-white/[0.07] bg-[#0A0C10] p-3">
      <svg
        viewBox="0 0 220 56"
        className="h-[44px] w-full max-w-[200px]"
        aria-hidden="true"
      >
        <line
          x1="8"
          y1="28"
          x2="212"
          y2="28"
          stroke="#8E95A2"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <rect
          x="44"
          y="10"
          width="132"
          height="36"
          rx="12"
          fill="#C9A87C"
          stroke="#7C6244"
          strokeWidth="1.5"
        />
        <rect x="66" y="10" width="12" height="36" fill={bands[0].hex} />
        <rect x="90" y="10" width="12" height="36" fill={bands[1].hex} />
        <rect x="114" y="10" width="12" height="36" fill={bands[2].hex} />
        <rect x="148" y="10" width="10" height="36" fill={bands[3].hex} />
      </svg>
      <span className="font-mono text-[11.5px] font-medium text-[#F5F6F8]">
        {label}
      </span>
      <span className="text-center text-[10.5px] text-[#525866]">
        {bands[0].name} · {bands[1].name} · {bands[2].name} · {bands[3].name}
      </span>
    </div>
  );
}

export function LabTools() {
  const [vin, setVin] = useState(5.0);
  const [r1, setR1] = useState(1000);
  const [r2, setR2] = useState(2000);

  const [ledVs, setLedVs] = useState(3.3);
  const [ledVf, setLedVf] = useState(2.0);
  const [ledMa, setLedMa] = useState(15);

  const [capMah, setCapMah] = useState(1500);
  const [idleMa, setIdleMa] = useState(180);
  const [peakMa, setPeakMa] = useState(720);
  const [dutyPct, setDutyPct] = useState(30);

  const divRes = calculateVoltageDivider(vin, r1, r2);
  const ledRes = calculateLedResistor(ledVs, ledVf, ledMa);
  const batRes = calculateBatteryRuntime(capMah, idleMa, peakMa, dutyPct);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Voltage Divider */}
        <section className="space-y-4 rounded-xl border border-white/[0.07] bg-[#0A0C10] p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold text-[#F5F6F8]">
              Voltage Divider
            </h3>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#8E95A2]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: divRes.safeFor3v3 ? "#34D399" : "#E5534B",
                }}
              />
              {divRes.safeFor3v3 ? "3.3V GPIO Safe" : "Check Range"}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label
                className="mb-1 block text-[11.5px] text-[#525866]"
                htmlFor="div-vin"
              >
                Vin (V)
              </label>
              <input
                id="div-vin"
                type="number"
                step="0.1"
                min="0.5"
                max="30"
                value={vin}
                onChange={(e) => setVin(Number(e.target.value) || 0)}
                className="input-field h-9 w-full px-2.5 font-mono text-[13px]"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-[11.5px] text-[#525866]"
                htmlFor="div-r1"
              >
                R1 Top (Ω)
              </label>
              <input
                id="div-r1"
                type="number"
                step="100"
                min="10"
                value={r1}
                onChange={(e) => setR1(Number(e.target.value) || 10)}
                className="input-field h-9 w-full px-2.5 font-mono text-[13px]"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-[11.5px] text-[#525866]"
                htmlFor="div-r2"
              >
                R2 GND (Ω)
              </label>
              <input
                id="div-r2"
                type="number"
                step="100"
                min="10"
                value={r2}
                onChange={(e) => setR2(Number(e.target.value) || 10)}
                className="input-field h-9 w-full px-2.5 font-mono text-[13px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 divide-x divide-white/[0.07] border-y border-white/[0.07] py-2.5">
            <div className="pr-3">
              <span className="block text-[11px] text-[#525866]">Output Vout</span>
              <p className="mt-0.5 font-mono text-[20px] font-medium text-[#E2A15F] tabular">
                {divRes.vout} V
              </p>
            </div>
            <div className="pl-3.5">
              <span className="block text-[11px] text-[#525866]">Current</span>
              <p className="mt-0.5 font-mono text-[20px] font-medium text-[#F5F6F8] tabular">
                {divRes.currentMa} mA
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <ResistorSvg
              bands={divRes.r1Bands}
              label={`R1 = ${formatOhms(r1)}`}
            />
            <ResistorSvg
              bands={divRes.r2Bands}
              label={`R2 = ${formatOhms(r2)}`}
            />
          </div>
        </section>

        {/* 2. LED Resistor */}
        <section className="space-y-4 rounded-xl border border-white/[0.07] bg-[#0A0C10] p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-semibold text-[#F5F6F8]">
              LED Resistor (E24)
            </h3>
            <span className="font-mono text-[11px] text-[#525866]">
              4-Band IEC
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label
                className="mb-1 block text-[11.5px] text-[#525866]"
                htmlFor="led-vs"
              >
                Supply (V)
              </label>
              <input
                id="led-vs"
                type="number"
                step="0.1"
                value={ledVs}
                onChange={(e) => setLedVs(Number(e.target.value) || 0)}
                className="input-field h-9 w-full px-2.5 font-mono text-[13px]"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-[11.5px] text-[#525866]"
                htmlFor="led-vf"
              >
                LED Vf (V)
              </label>
              <input
                id="led-vf"
                type="number"
                step="0.1"
                value={ledVf}
                onChange={(e) => setLedVf(Number(e.target.value) || 0)}
                className="input-field h-9 w-full px-2.5 font-mono text-[13px]"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-[11.5px] text-[#525866]"
                htmlFor="led-ma"
              >
                Target (mA)
              </label>
              <input
                id="led-ma"
                type="number"
                step="1"
                value={ledMa}
                onChange={(e) => setLedMa(Number(e.target.value) || 1)}
                className="input-field h-9 w-full px-2.5 font-mono text-[13px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/[0.07] border-y border-white/[0.07] py-2.5">
            <div className="pr-2">
              <span className="block text-[11px] text-[#525866]">E24 Std</span>
              <p className="mt-0.5 font-mono text-[17px] font-medium text-[#E2A15F]">
                {formatOhms(ledRes.standardOhms)}
              </p>
            </div>
            <div className="px-2.5">
              <span className="block text-[11px] text-[#525866]">Actual I</span>
              <p className="mt-0.5 font-mono text-[17px] font-medium text-[#34D399] tabular">
                {ledRes.actualMa} mA
              </p>
            </div>
            <div className="pl-2.5">
              <span className="block text-[11px] text-[#525866]">Power</span>
              <p className="mt-0.5 font-mono text-[17px] font-medium text-[#F5F6F8] tabular">
                {ledRes.powerMw} mW
              </p>
            </div>
          </div>

          <ResistorSvg
            bands={ledRes.bands}
            label={`Use ${formatOhms(ledRes.standardOhms)} (exact ${ledRes.exactOhms} Ω)`}
          />
        </section>
      </div>

      {/* 3. Battery Runtime */}
      <section className="space-y-4 rounded-xl border border-white/[0.07] bg-[#0A0C10] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14px] font-semibold text-[#F5F6F8]">
            Battery Runtime &amp; Load Calculator
          </h3>
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#8E95A2]">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: batRes.usbSafe ? "#34D399" : "#E2A15F",
              }}
            />
            {batRes.usbSafe
              ? "USB 500 mA Safe"
              : "Peak > 480 mA — External Buck Recommended"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div>
            <label
              className="mb-1 block text-[11.5px] text-[#525866]"
              htmlFor="bat-cap"
            >
              Capacity (mAh)
            </label>
            <input
              id="bat-cap"
              type="number"
              step="100"
              value={capMah}
              onChange={(e) => setCapMah(Number(e.target.value) || 100)}
              className="input-field h-9 w-full px-2.5 font-mono text-[13px]"
            />
          </div>
          <div>
            <label
              className="mb-1 block text-[11.5px] text-[#525866]"
              htmlFor="bat-idle"
            >
              Idle (mA)
            </label>
            <input
              id="bat-idle"
              type="number"
              step="10"
              value={idleMa}
              onChange={(e) => setIdleMa(Number(e.target.value) || 0)}
              className="input-field h-9 w-full px-2.5 font-mono text-[13px]"
            />
          </div>
          <div>
            <label
              className="mb-1 block text-[11.5px] text-[#525866]"
              htmlFor="bat-peak"
            >
              Peak (mA)
            </label>
            <input
              id="bat-peak"
              type="number"
              step="20"
              value={peakMa}
              onChange={(e) => setPeakMa(Number(e.target.value) || 0)}
              className="input-field h-9 w-full px-2.5 font-mono text-[13px]"
            />
          </div>
          <div>
            <label
              className="mb-1 block text-[11.5px] text-[#525866]"
              htmlFor="bat-duty"
            >
              Peak Duty ({dutyPct}%)
            </label>
            <input
              id="bat-duty"
              type="range"
              min="0"
              max="100"
              value={dutyPct}
              onChange={(e) => setDutyPct(Number(e.target.value))}
              className="mt-2.5 w-full accent-[#E2A15F]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 divide-y divide-white/[0.07] border-t border-white/[0.07] pt-3 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="py-2 sm:pr-4">
            <span className="block text-[11px] text-[#525866]">Average Load</span>
            <p className="mt-0.5 font-mono text-[20px] font-medium text-[#F5F6F8] tabular">
              {batRes.avgMa} mA
            </p>
          </div>
          <div className="py-2 sm:px-4">
            <span className="block text-[11px] text-[#525866]">
              Est. Runtime (85%)
            </span>
            <p className="mt-0.5 font-mono text-[20px] font-medium text-[#34D399] tabular">
              {batRes.runtimeHours} hrs
            </p>
          </div>
          <div className="py-2 sm:pl-4">
            <span className="block text-[11px] text-[#525866]">
              Peak / USB Limit
            </span>
            <p className="mt-0.5 font-mono text-[20px] font-medium text-[#E2A15F] tabular">
              {peakMa} / 500 mA
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
