"use client";

import React, { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { useWorkbench } from "@/lib/workbench-context";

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

  const readinessDot =
    readinessScore >= 80 && clearedForPowerOn
      ? "#34D399"
      : clearedForPowerOn
        ? "#E2A15F"
        : "#E5534B";

  const readinessLabel =
    readinessScore >= 80 && clearedForPowerOn
      ? "Cleared for sign-off"
      : clearedForPowerOn
        ? "In review"
        : "Not cleared for power-on";

  return (
    <div className="print-sheet mx-auto max-w-4xl px-6 py-8">
      {/* Top Action Strip */}
      <div className="no-print mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.07] pb-6">
        <div>
          <p className="text-[12.5px] font-medium text-[#E2A15F]">
            Lab Verification Dossier
          </p>
          <h1 className="font-display mt-1 text-[28px] font-semibold text-[#F5F6F8]">
            Instructor Sign-Off
          </h1>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-primary"
        >
          <Printer className="h-3.5 w-3.5" strokeWidth={1.6} />
          Print / Save PDF Report
        </button>
      </div>

      {/* Swiss Engineering Document Sheet */}
      <div className="print-card space-y-10 rounded-xl border border-white/[0.07] bg-[#0C0E12] p-7 sm:p-9">
        {/* Document Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end">
          <div>
            <BrandLogo
              size={24}
              className="print-ink text-[#F5F6F8]"
              wordmarkClassName="print-ink font-display text-[18px] font-semibold text-[#F5F6F8]"
            />
            <p className="print-muted mt-1.5 text-[12.5px] text-[#8E95A2]">
              Robotics &amp; Embedded Systems · Pre-Power Safety &amp; Viva Record
            </p>
          </div>
          <div className="sm:text-right">
            <span className="print-muted block text-[11px] text-[#525866]">
              Date
            </span>
            <span className="print-ink font-mono text-[13px] text-[#F5F6F8]">
              {reportDate}
            </span>
          </div>
        </div>

        {/* Clean Underline Identity Inputs (Zero Hardcoded Student Names/IDs) */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="student-name"
              className="print-muted block text-[11.5px] text-[#525866]"
            >
              Student Name
            </label>
            <input
              id="student-name"
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter student name"
              autoComplete="off"
              className="print-field mt-1.5 w-full border-b border-white/[0.14] bg-transparent pb-2 text-[14px] text-[#F5F6F8] placeholder:text-[#525866] focus:border-[#E2A15F] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="student-id"
              className="print-muted block text-[11.5px] text-[#525866]"
            >
              SAP / Roll ID
            </label>
            <input
              id="student-id"
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="Enter SAP / Roll ID"
              autoComplete="off"
              className="print-field mt-1.5 w-full border-b border-white/[0.14] bg-transparent pb-2 font-mono text-[13.5px] text-[#F5F6F8] placeholder:text-[#525866] focus:border-[#E2A15F] focus:outline-none"
            />
          </div>

          <div>
            <span className="print-muted block text-[11.5px] text-[#525866]">
              Project
            </span>
            <p className="print-ink mt-1.5 truncate border-b border-white/[0.07] pb-2 text-[14px] font-medium text-[#F5F6F8]">
              {blueprint.project_title}
            </p>
          </div>

          <div>
            <span className="print-muted block text-[11.5px] text-[#525866]">
              Target MCU
            </span>
            <p className="print-ink mt-1.5 border-b border-white/[0.07] pb-2 font-mono text-[13.5px] text-[#E2A15F]">
              {blueprint.recommended_mcu}
            </p>
          </div>
        </div>

        {/* Horizontal Telemetry Summary Strip */}
        <div className="grid grid-cols-2 border-y border-white/[0.08] sm:grid-cols-5">
          {[
            {
              label: "Hazards Resolved",
              value: `${resolvedCount}/${totalHazards}`,
            },
            {
              label: "3D Power-On",
              value:
                powerState === "energized"
                  ? "Verified"
                  : powerState === "tripped"
                    ? "Tripped"
                    : "Standby",
            },
            {
              label: "Checklist",
              value: `${checklistCompletionPct}%`,
            },
            {
              label: "UART Debugged",
              value: String(diagnostics.length + faultsInjected.length),
            },
            {
              label: "Readiness Score",
              value: `${readinessScore}/100`,
              dot: readinessDot,
            },
          ].map((m, idx) => (
            <div
              key={m.label}
              className={`py-4 ${idx > 0 ? "sm:border-l sm:border-white/[0.08] sm:pl-4" : "pr-4"}`}
            >
              <span className="print-muted block text-[11.5px] text-[#525866]">
                {m.label}
              </span>
              <span className="print-ink mt-1 inline-flex items-center gap-2 font-mono text-[18px] font-medium text-[#F5F6F8] tabular">
                {m.dot && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: m.dot }}
                  />
                )}
                {m.value}
              </span>
            </div>
          ))}
        </div>

        <p className="print-muted -mt-6 flex items-center gap-2 text-[12px] text-[#8E95A2]">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: readinessDot }}
          />
          Status: <span className="print-ink text-[#F5F6F8]">{readinessLabel}</span> ·
          Viva Score{" "}
          <span className="print-ink font-mono text-[#F5F6F8]">
            {vivaGrade.correct}/{vivaGrade.total}
          </span>
        </p>

        {/* Interactive 3-Question Project Viva Check */}
        {blueprint.viva_questions.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-2.5">
              <h2 className="print-ink text-[15px] font-semibold text-[#F5F6F8]">
                3-Question Circuit Viva Check
              </h2>
              <span className="print-ink font-mono text-[12.5px] text-[#E2A15F] tabular">
                Score: {vivaGrade.correct} / {vivaGrade.total}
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
                      <p className="print-ink text-[14px] font-medium text-[#F5F6F8]">
                        <span className="mr-2 font-mono text-[12px] text-[#E2A15F]">
                          Q{qIdx + 1}
                        </span>
                        {q.question}
                      </p>
                      {isAnswered && (
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] text-[#F5F6F8]">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: isCorrect
                                ? "#34D399"
                                : "#E5534B",
                            }}
                          />
                          {isCorrect ? "Correct" : "Review"}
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
                                ? "border-[#E2A15F]/60 bg-[#12151B] font-medium text-[#F5F6F8]"
                                : correctOpt
                                  ? "border-[#34D399]/40 bg-[#0A0C10] text-[#F5F6F8]"
                                  : "border-white/[0.07] bg-[#0A0C10] text-[#8E95A2] hover:border-white/[0.15] hover:text-[#F5F6F8]"
                            }`}
                          >
                            <span className="mr-2 font-mono text-[11px] text-[#E2A15F]">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <p className="print-muted text-[12.5px] leading-relaxed text-[#8E95A2]">
                        <span className="font-medium text-[#E2A15F]">
                          Note:{" "}
                        </span>
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Safety Audit Summary Table */}
        {blueprint.hazards.length > 0 && (
          <div>
            <h2 className="print-ink mb-3 text-[14.5px] font-semibold text-[#F5F6F8]">
              Safety Audit Record
            </h2>
            <div className="overflow-x-auto">
              <table className="print-table w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[11.5px] font-medium text-[#525866]">
                    <th className="py-2 pr-4">Hazard</th>
                    <th className="px-4 py-2">Affected Pins</th>
                    <th className="py-2 pl-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {blueprint.hazards.map((h) => {
                    const done = resolvedHazardIds.includes(h.id);
                    return (
                      <tr key={h.id}>
                        <td className="print-ink py-2.5 pr-4 font-medium text-[#F5F6F8]">
                          {h.title}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[11.5px] text-[#8E95A2]">
                          {h.affectedPins}
                        </td>
                        <td className="py-2.5 pl-4 text-right">
                          <span className="print-ink inline-flex items-center gap-1.5 text-[12px] text-[#F5F6F8]">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor: done
                                  ? "#34D399"
                                  : h.severity === "critical"
                                    ? "#E5534B"
                                    : "#E2A15F",
                              }}
                            />
                            {done ? "Resolved" : "Open"}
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

        {/* Instructor Remarks & Signature */}
        <div>
          <label
            htmlFor="instructor-notes"
            className="print-ink mb-2 block text-[13px] font-medium text-[#F5F6F8]"
          >
            Instructor Remarks
          </label>
          <textarea
            id="instructor-notes"
            rows={3}
            value={instructorNotes}
            onChange={(e) => setInstructorNotes(e.target.value)}
            placeholder="Record wiring inspection notes, continuity checks, or viva observations..."
            className="print-field input-field w-full px-3.5 py-2.5 text-[13px]"
          />
        </div>

        <div className="grid grid-cols-1 gap-10 border-t border-white/[0.08] pt-6 sm:grid-cols-2">
          <div>
            <div className="h-9 border-b border-white/[0.16]" />
            <p className="print-muted mt-2 text-[12px] text-[#525866]">
              Student Signature
              {studentName.trim() ? ` · ${studentName.trim()}` : ""}
            </p>
          </div>
          <div>
            <div className="h-9 border-b border-white/[0.16]" />
            <p className="print-muted mt-2 text-[12px] text-[#525866]">
              Lab Instructor Sign-Off &amp; Date
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
