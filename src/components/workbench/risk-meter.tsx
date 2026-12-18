"use client";

import React from "react";
import { Lock, Unlock } from "lucide-react";

interface RiskMeterProps {
  score: number;
  unresolvedCritical: number;
  cleared: boolean;
  totalHazards: number;
  resolvedHazards: number;
}

export function RiskMeter({
  score,
  unresolvedCritical,
  cleared,
  totalHazards,
  resolvedHazards,
}: RiskMeterProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const dotColor =
    unresolvedCritical > 0 || clamped >= 65
      ? "#EF4444"
      : clamped >= 30
        ? "#F59E0B"
        : "#10B981";
  const statusLabel =
    unresolvedCritical > 0 || clamped >= 65
      ? "Critical risk"
      : clamped >= 30
        ? "Verify before power"
        : "Low risk";

  return (
    <div className="panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="h-1.5 w-1.5 rounded-full shrink-0"
              style={{ backgroundColor: dotColor }}
            />
            <span className="label-mono">Magic Smoke Risk</span>
            <span className="text-[11px] text-[#868E9C]">· {statusLabel}</span>
          </div>

          <div className="mt-1.5 flex items-baseline gap-3">
            <span className="font-mono text-[26px] font-semibold leading-none tracking-[-0.03em] text-[#F4F6F9] tabular">
              {clamped}%
            </span>
            <span className="text-[12px] text-[#868E9C] tabular">
              {resolvedHazards}/{totalHazards} hazards addressed
              {unresolvedCritical > 0
                ? ` · ${unresolvedCritical} critical blocking power-on`
                : " · 0 critical blockers"}
            </span>
          </div>
        </div>

        <div className="inline-flex h-8 items-center gap-2 rounded-md border border-white/[0.08] bg-[#151821] px-3 text-[12px] font-medium text-[#F4F6F9]">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: cleared ? "#10B981" : "#EF4444" }}
          />
          {cleared ? (
            <>
              <Unlock className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.7} />
              Cleared for Power-On
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5 text-[#EF4444]" strokeWidth={1.7} />
              Power-On Locked
            </>
          )}
        </div>
      </div>

      <div className="mt-3.5">
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full transition-[width,background-color] duration-300 ease-out"
            style={{
              width: `${clamped}%`,
              backgroundColor: dotColor,
            }}
          />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#6B7280]">
          <span>0% Safe</span>
          <span>30% Caution</span>
          <span>65% Danger</span>
          <span>100% Smoke</span>
        </div>
      </div>
    </div>
  );
}
