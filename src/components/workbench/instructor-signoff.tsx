"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Printer } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { useWorkbench } from "@/lib/workbench-context";

const HardwareBanner3D = dynamic(
  () =>
    import("@/components/three/hardware-banner-3d").then((mod) => ({
      default: mod.HardwareBanner3D,
    })),
  { ssr: false }
);

export function InstructorSignOff() {
  const {
    blueprint,
    resolvedHazardIds,
    diagnostics,
    faultsInjected,
    studentName,
    setStudentName,
    studentId,
    setStudentId,
    instructorNotes,
    setInstructorNotes,
    vivaAnswers,
    setVivaAnswer,
    vivaGrade,
    powerState,
    clearedForPowerOn,
    checklistCompletionPct,
    readinessScore,
  } = useWorkbench();

  const [reportDate, setReportDate] = useState("—");
  useEffect(() => {
    queueMicrotask(() => {
      setReportDate(
        new Date().toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      );
    });
  }, []);

  const totalHazards = blueprint.hazards.length;
  const resolvedCount = blueprint.hazards.filter((h) =>
    resolvedHazardIds.includes(h.id)
  ).length;

  const readinessDotClass =
    readinessScore >= 80 && clearedForPowerOn
      ? "bg-emerald-300/90"
      : clearedForPowerOn
        ? "bg-white/80"
        : "bg-rose-400/90";

  const readinessLabel =
    readinessScore >= 80 && clearedForPowerOn
      ? "Ready for sign-off"
      : clearedForPowerOn
        ? "In progress"
        : "Fix open safety tips before power-on";

  return (
    <div className="print-sheet mx-auto max-w-3xl px-4 py-8 sm:px-6">
      {/* Top-Down 3D Circuit Board Header (Hidden on Print) */}
      <div className="no-print machined relative mb-7 h-[175px] w-full overflow-hidden rounded-xl bg-[#07090D]">
        <HardwareBanner3D
          components={blueprint.component_models}
          connections={blueprint.wiring_svg_connections}
          topDown
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(7,9,13,0.92) 0%, rgba(7,9,13,0.45) 52%, rgba(7,9,13,0.18) 100%)",
          }}
        />
        <div className="absolute inset-0 flex flex-wrap items-end justify-between gap-4 p-5">
          <div>
            <p className="text-[12px] font-medium text-[#C4D5F2]">
              Lab Sign-Off Report
            </p>
            <h1 className="font-display mt-1 text-[24px] font-semibold text-[#F4F6FA]">
              {blueprint.project_title}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary h-9 px-4 text-[13px]"
          >
            <Printer className="h-3.5 w-3.5" strokeWidth={1.6} />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Formal Student Report Sheet (Clean White-Paper @media print) */}
      <div className="print-card space-y-9 rounded-xl border border-white/[0.08] bg-[#0B0D12] p-6 sm:p-8">
        {/* Document Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end">
          <div>
            <BrandLogo
              size={22}
              className="print-ink text-[#F4F6FA]"
              wordmarkClassName="print-ink font-display text-[17px] font-semibold text-[#F4F6FA]"
            />
            <p className="print-muted mt-1 text-[12.5px] text-[#8D95A5]">
              Hardware Safety Check &amp; Lab Sign-Off Sheet
            </p>
          </div>
          <div className="sm:text-right">
            <span className="print-muted block text-[11px] text-[#525A6B]">
              Date
            </span>
            <span className="print-ink font-mono text-[13px] text-[#F4F6FA]">
              {reportDate}
            </span>
          </div>
        </div>

        {/* Clean Empty Student Inputs (Never Hardcoded) */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="student-name"
              className="print-muted block text-[11.5px] text-[#525A6B]"
            >
              Student Name
            </label>
            <input
              id="student-name"
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Your full name"
              autoComplete="off"
              className="print-field mt-1.5 w-full border-b border-white/[0.14] bg-transparent pb-2 text-[14px] text-[#F4F6FA] placeholder:text-[#525A6B] focus:border-[#C4D5F2] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="student-id"
              className="print-muted block text-[11.5px] text-[#525A6B]"
            >
              SAP / Roll ID
            </label>
            <input
              id="student-id"
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="Enter ID number"
              autoComplete="off"
              className="print-field mt-1.5 w-full border-b border-white/[0.14] bg-transparent pb-2 font-mono text-[13.5px] text-[#F4F6FA] placeholder:text-[#525A6B] focus:border-[#C4D5F2] focus:outline-none"
            />
          </div>

          <div>
            <span className="print-muted block text-[11.5px] text-[#525A6B]">
              Project
            </span>
            <p className="print-ink mt-1.5 border-b border-white/[0.07] pb-2 text-[14px] font-medium text-[#F4F6FA]">
              {blueprint.project_title}
            </p>
          </div>

          <div>
            <span className="print-muted block text-[11.5px] text-[#525A6B]">
              Board
            </span>
            <p className="print-ink mt-1.5 border-b border-white/[0.07] pb-2 font-mono text-[13.5px] text-[#C4D5F2]">
              {blueprint.recommended_mcu}
            </p>
          </div>
        </div>

        {/* Horizontal Readiness Summary */}
        <div className="grid grid-cols-2 border-y border-white/[0.08] sm:grid-cols-5">
          {[
            { label: "Safety Fixed", value: `${resolvedCount}/${totalHazards}` },
            {
              label: "3D Power Test",
              value:
                powerState === "energized"
                  ? "Passed"
                  : powerState === "tripped"
                    ? "Blocked"
                    : "Not run",
            },
            { label: "Checklist", value: `${checklistCompletionPct}%` },
            {
              label: "Checks Run",
              value: String(diagnostics.length + faultsInjected.length),
            },
            {
              label: "Readiness",
              value: `${readinessScore}/100`,
              hasDot: true,
            },
          ].map((m, idx) => (
            <div
              key={m.label}
              className={`py-4 ${idx > 0 ? "sm:border-l sm:border-white/[0.08] sm:pl-4" : "pr-4"}`}
            >
              <span className="print-muted block text-[11.5px] text-[#525A6B]">
                {m.label}
              </span>
              <span className="print-ink mt-1 inline-flex items-center gap-2 font-mono text-[17px] font-medium text-[#F4F6FA] tabular">
                {m.hasDot && (
                  <span className={`h-1.5 w-1.5 rounded-full ${readinessDotClass}`} />
                )}
                {m.value}
              </span>
            </div>
          ))}
        </div>

        <p className="print-muted -mt-5 flex flex-wrap items-center gap-2 text-[12.5px] text-[#8D95A5]">
          <span className={`h-1.5 w-1.5 rounded-full ${readinessDotClass}`} />
          <span>
            Status: <span className="print-ink text-[#F4F6FA]">{readinessLabel}</span>
          </span>
          <span className="text-white/20">·</span>
          <span>
            Quiz Score{" "}
            <span className="print-ink font-mono text-[#F4F6FA]">
              {vivaGrade.correct}/{vivaGrade.total}
            </span>
          </span>
        </p>

        {/* Plain-English 3-Question Viva Readiness Check */}
        {blueprint.viva_questions.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-2.5">
              <h2 className="print-ink text-[15px] font-semibold text-[#F4F6FA]">
                3-Question Circuit Quiz
              </h2>
              <span className="print-ink font-mono text-[12.5px] text-[#C4D5F2] tabular">
                {vivaGrade.correct} / {vivaGrade.total} correct
              </span>
            </div>

            <div className="divide-y divide-white/[0.07]">
              {blueprint.viva_questions.map((q, qIdx) => {
                const chosen = vivaAnswers[q.id];
                const isAnswered = typeof chosen === "number";
                const isCorrect = isAnswered && chosen === q.correctIndex;

                return (
                  <div
                    key={q.id}
                    className="space-y-3 py-5 first:pt-1 last:pb-0"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="print-ink text-[14px] font-medium text-[#F4F6FA]">
                        <span className="mr-2 font-mono text-[12px] text-[#C4D5F2]">
                          Q{qIdx + 1}
                        </span>
                        {q.question}
                      </p>
                      {isAnswered && (
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] text-[#F4F6FA]">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isCorrect ? "bg-emerald-300/90" : "bg-rose-400/90"
                            }`}
                          />
                          {isCorrect ? "Correct" : "Try again"}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {q.options.map((opt, optIdx) => {
                        const selected = chosen === optIdx;
                        const correctOpt =
                          isAnswered && optIdx === q.correctIndex;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => setVivaAnswer(q.id, optIdx)}
                            className={`cursor-pointer rounded-lg border px-3.5 py-2.5 text-left text-[12.5px] transition-colors ${
                              selected
                                ? "border-[#C4D5F2]/60 bg-[#151B27] font-medium text-[#F4F6FA]"
                                : correctOpt
                                  ? "border-emerald-300/40 bg-[#080A0F] text-[#F4F6FA]"
                                  : "border-white/[0.07] bg-[#080A0F] text-[#8D95A5] hover:border-white/[0.15] hover:text-[#F4F6FA]"
                            }`}
                          >
                            <span className="mr-2 font-mono text-[11px] text-[#C4D5F2]">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <p className="print-muted text-[12.5px] leading-relaxed text-[#8D95A5]">
                        <span className="font-medium text-[#F4F6FA]">Why: </span>
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Safety Record Table */}
        {blueprint.hazards.length > 0 && (
          <div>
            <h2 className="print-ink mb-3 text-[14.5px] font-semibold text-[#F4F6FA]">
              Safety Checks Summary
            </h2>
            <div className="overflow-x-auto">
              <table className="print-table w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[11.5px] font-medium text-[#525A6B]">
                    <th className="py-2 pr-4">Safety Check</th>
                    <th className="px-4 py-2">Pins</th>
                    <th className="py-2 pl-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {blueprint.hazards.map((h) => {
                    const done = resolvedHazardIds.includes(h.id);
                    return (
                      <tr key={h.id}>
                        <td className="print-ink py-2.5 pr-4 font-medium text-[#F4F6FA]">
                          {h.title}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[11.5px] text-[#8D95A5]">
                          {h.affectedPins}
                        </td>
                        <td className="py-2.5 pl-4 text-right">
                          <span className="print-ink inline-flex items-center gap-1.5 text-[12px] text-[#F4F6FA]">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                done
                                  ? "bg-emerald-300/90"
                                  : h.severity === "critical"
                                    ? "bg-rose-400/90"
                                    : "bg-white/75"
                              }`}
                            />
                            {done ? "Fixed" : "Open"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Instructor Notes & Signatures */}
        <div>
          <label
            htmlFor="instructor-notes"
            className="print-ink mb-2 block text-[13px] font-medium text-[#F4F6FA]"
          >
            Instructor Notes
          </label>
          <textarea
            id="instructor-notes"
            rows={3}
            value={instructorNotes}
            onChange={(e) => setInstructorNotes(e.target.value)}
            placeholder="Add any wiring check notes or feedback here..."
            className="print-field input-field w-full px-3.5 py-2.5 text-[13px]"
          />
        </div>

        <div className="grid grid-cols-1 gap-10 border-t border-white/[0.08] pt-6 sm:grid-cols-2">
          <div>
            <div className="h-9 border-b border-white/[0.16]" />
            <p className="print-muted mt-2 text-[12px] text-[#525A6B]">
              Student Signature
              {studentName.trim() ? ` · ${studentName.trim()}` : ""}
            </p>
          </div>
          <div>
            <div className="h-9 border-b border-white/[0.16]" />
            <p className="print-muted mt-2 text-[12px] text-[#525A6B]">
              Instructor Sign-Off &amp; Date
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
