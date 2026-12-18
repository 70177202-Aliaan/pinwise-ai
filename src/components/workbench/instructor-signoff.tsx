"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { useWorkbench } from "@/lib/workbench-context";

export function InstructorSignOff() {
  const {
    blueprint,
    resolvedHazardIds,
    completedStepIds,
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
    placedComponents,
    userWires,
    powerState,
    currentRiskScore,
    unresolvedCriticalCount,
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
  const totalSteps = blueprint.bringup_checklist.length;
  const completedSteps = blueprint.bringup_checklist.filter((s) =>
    completedStepIds.includes(s.id)
  ).length;

  const readinessTone =
    readinessScore >= 80 && clearedForPowerOn
      ? {
          label: "Approved for sign-off",
          dot: "#10B981",
          text: "text-[#10B981]",
          print: "print-badge-pass",
        }
      : clearedForPowerOn
        ? {
            label: "In progress — review",
            dot: "#F59E0B",
            text: "text-[#F59E0B]",
            print: "print-badge-warn",
          }
        : {
            label: "Not ready for power-on",
            dot: "#EF4444",
            text: "text-[#EF4444]",
            print: "print-badge-crit",
          };

  return (
    <div className="print-sheet mx-auto max-w-5xl space-y-5 px-5 py-6">
      <div className="no-print panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <span className="label-mono">Instructor Portal · Viva &amp; Audit</span>
          <h1 className="mt-1 text-[18px] font-semibold tracking-[-0.02em] text-[#F4F6F9]">
            Lab Readiness Verification &amp; Sign-Off Report
          </h1>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-primary"
        >
          <Printer className="h-4 w-4" strokeWidth={1.8} />
          Print / Save PDF Lab Report
        </button>
      </div>

      <div className="print-card panel space-y-6 p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center">
          <div>
            <BrandLogo
              size={26}
              className="print-ink text-[#F4F6F9]"
              wordmarkClassName="print-ink text-[18px] font-semibold tracking-[-0.02em] text-[#F4F6F9]"
            />
            <p className="print-muted label-mono mt-1.5">
              Robotics &amp; Embedded Systems · Pre-Power Safety, Viva &amp;
              Bench Sign-Off
            </p>
          </div>
          <div className="sm:text-right">
            <span className="print-muted label-mono block">Report Date</span>
            <span className="print-ink font-mono text-[13px] text-[#F4F6F9]">
              {reportDate}
            </span>
          </div>
        </div>

        {/* Clean empty-placeholder student identity inputs (zero hardcoded names/IDs) */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="student-name"
              className="print-muted label-mono mb-1.5 block"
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
              className="print-field input-clean h-9 w-full px-3 text-[13px]"
            />
          </div>
          <div>
            <label
              htmlFor="student-id"
              className="print-muted label-mono mb-1.5 block"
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
              className="print-field input-clean h-9 w-full px-3 font-mono text-[13px]"
            />
          </div>
          <div>
            <span className="print-muted label-mono mb-1.5 block">
              Project Title
            </span>
            <div className="print-card panel-inset print-ink flex h-9 items-center truncate px-3 text-[13px] font-medium text-[#F4F6F9]">
              {blueprint.project_title}
            </div>
          </div>
          <div>
            <span className="print-muted label-mono mb-1.5 block">
              Target MCU
            </span>
            <div className="print-card panel-inset print-ink flex h-9 items-center px-3 font-mono text-[12.5px] font-semibold text-[#00D4FF]">
              {blueprint.recommended_mcu}
            </div>
          </div>
        </div>

        {/* Lab Readiness Score + 6 Real Session Audit Metrics */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="print-card panel-inset flex flex-col justify-between p-5 lg:col-span-5">
            <div className="flex items-start justify-between gap-2">
              <span className="print-muted label-mono">
                Lab Readiness Score
              </span>
              <span
                className={`${readinessTone.print} inline-flex items-center gap-1.5 rounded border border-white/[0.08] px-2 py-0.5 text-[11px] font-medium ${readinessTone.text}`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: readinessTone.dot }}
                />
                {readinessTone.label}
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="print-ink font-mono text-[44px] font-semibold leading-none tracking-[-0.04em] text-[#F4F6F9] tabular">
                {readinessScore}
              </span>
              <span className="print-muted font-mono text-[14px] text-[#868E9C]">
                / 100
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${readinessScore}%`,
                  backgroundColor: readinessTone.dot,
                }}
              />
            </div>
            <p className="print-muted mt-2.5 text-[11.5px] text-[#868E9C]">
              35% hazards · 35% checklist · 15% Viva ({vivaGrade.correct}/
              {vivaGrade.total}) · 15% bench/power.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-7">
            <div className="print-card panel-inset p-3.5">
              <div className="flex items-center justify-between text-[#868E9C]">
                <span className="print-muted label-mono">Hazards</span>
                <ShieldAlert className="h-4 w-4 text-[#00D4FF]" strokeWidth={1.7} />
              </div>
              <p className="print-ink mt-1.5 font-mono text-[22px] font-semibold text-[#F4F6F9] tabular">
                {resolvedCount}/{totalHazards}
              </p>
              <p className="print-muted text-[11px] text-[#868E9C] tabular">
                {unresolvedCriticalCount} crit · Risk {currentRiskScore}%
              </p>
            </div>

            <div className="print-card panel-inset p-3.5">
              <div className="flex items-center justify-between text-[#868E9C]">
                <span className="print-muted label-mono">Checklist</span>
                <ClipboardCheck className="h-4 w-4 text-[#00D4FF]" strokeWidth={1.7} />
              </div>
              <p className="print-ink mt-1.5 font-mono text-[22px] font-semibold text-[#F4F6F9] tabular">
                {checklistCompletionPct}%
              </p>
              <p className="print-muted text-[11px] text-[#868E9C] tabular">
                {completedSteps} of {totalSteps} verified
              </p>
            </div>

            <div className="print-card panel-inset p-3.5">
              <div className="flex items-center justify-between text-[#868E9C]">
                <span className="print-muted label-mono">Viva Score</span>
                <GraduationCap className="h-4 w-4 text-[#00D4FF]" strokeWidth={1.7} />
              </div>
              <p className="print-ink mt-1.5 font-mono text-[22px] font-semibold text-[#00D4FF] tabular">
                {vivaGrade.correct}/{vivaGrade.total}
              </p>
              <p className="print-muted text-[11px] text-[#868E9C]">
                {vivaGrade.answered} answered
              </p>
            </div>

            <div className="print-card panel-inset p-3.5">
              <div className="flex items-center justify-between text-[#868E9C]">
                <span className="print-muted label-mono">3D Power</span>
                <Zap className="h-4 w-4 text-[#00D4FF]" strokeWidth={1.7} />
              </div>
              <p
                className={`mt-1.5 text-[15px] font-semibold capitalize ${
                  powerState === "energized"
                    ? "print-ink text-[#10B981]"
                    : powerState === "tripped"
                      ? "print-ink text-[#EF4444]"
                      : "print-ink text-[#F4F6F9]"
                }`}
              >
                {powerState}
              </p>
              <p className="print-muted text-[11px] text-[#868E9C] tabular">
                {placedComponents.length} parts · {userWires.length} wires
              </p>
            </div>

            <div className="print-card panel-inset p-3.5">
              <div className="flex items-center justify-between text-[#868E9C]">
                <span className="print-muted label-mono">UART Debug</span>
                <Terminal className="h-4 w-4 text-[#00D4FF]" strokeWidth={1.7} />
              </div>
              <p className="print-ink mt-1.5 font-mono text-[22px] font-semibold text-[#F4F6F9] tabular">
                {diagnostics.length + faultsInjected.length}
              </p>
              <p className="print-muted text-[11px] text-[#868E9C] tabular">
                {diagnostics.length} AI · {faultsInjected.length} sim
              </p>
            </div>

            <div className="print-card panel-inset p-3.5">
              <div className="flex items-center justify-between text-[#868E9C]">
                <span className="print-muted label-mono">Power Gate</span>
                <ShieldCheck className="h-4 w-4 text-[#10B981]" strokeWidth={1.7} />
              </div>
              <p
                className={`mt-1.5 text-[15px] font-semibold ${
                  clearedForPowerOn
                    ? "print-ink text-[#10B981]"
                    : "print-ink text-[#EF4444]"
                }`}
              >
                {clearedForPowerOn ? "Cleared" : "Locked"}
              </p>
              <p className="print-muted text-[11px] text-[#868E9C]">
                {clearedForPowerOn ? "Safe to energize" : "Fix critical traps"}
              </p>
            </div>
          </div>
        </div>

        {/* 3-Question Viva Readiness Check (100% Client-Side Grading) */}
        {blueprint.viva_questions.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="print-ink label-mono inline-flex items-center gap-2 text-[#F4F6F9]">
                <GraduationCap className="h-4 w-4 text-[#00D4FF]" strokeWidth={1.8} />
                3-Question Circuit Viva Readiness Check
              </h2>
              <span className="print-ink font-mono text-[12px] font-semibold text-[#00D4FF] tabular">
                Score: {vivaGrade.correct} / {vivaGrade.total}
              </span>
            </div>

            <div className="space-y-3">
              {blueprint.viva_questions.map((q, qIdx) => {
                const chosen = vivaAnswers[q.id];
                const isAnswered = typeof chosen === "number";
                const isCorrect = isAnswered && chosen === q.correctIndex;

                return (
                  <div
                    key={q.id}
                    className="print-card space-y-2.5 rounded-md border border-white/[0.08] bg-[#090A0D] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="print-ink text-[13.5px] font-medium text-[#F4F6F9]">
                        Q{qIdx + 1}. {q.question}
                      </p>
                      {isAnswered && (
                        <span
                          className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[10.5px] ${
                            isCorrect
                              ? "print-badge-pass border-[#10B981]/35 text-[#10B981]"
                              : "print-badge-crit border-[#EF4444]/35 text-[#EF4444]"
                          }`}
                        >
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
                            className={`cursor-pointer rounded-md border px-3 py-2 text-left text-[12px] transition-colors ${
                              selected && isCorrect
                                ? "border-[#10B981]/50 bg-[#10B981]/[0.08] font-medium text-[#F4F6F9]"
                                : selected && !isCorrect
                                  ? "border-[#EF4444]/50 bg-[#EF4444]/[0.08] font-medium text-[#F4F6F9]"
                                  : correctOpt
                                    ? "border-[#10B981]/35 bg-[#10B981]/[0.05] text-[#10B981]"
                                    : "border-white/[0.08] bg-[#0E1015] text-[#868E9C] hover:border-white/[0.18] hover:text-[#F4F6F9]"
                            }`}
                          >
                            <span className="mr-1.5 font-mono text-[#00D4FF]">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <p className="print-muted border-t border-white/[0.06] pt-2 text-[12px] text-[#868E9C]">
                        <strong className="text-[#F4F6F9]">Explanation:</strong>{" "}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Safety Hazards Summary Table */}
        {blueprint.hazards.length > 0 && (
          <div>
            <h2 className="print-ink label-mono mb-2.5 inline-flex items-center gap-2 text-[#F4F6F9]">
              <FileText className="h-3.5 w-3.5 text-[#00D4FF]" strokeWidth={1.7} />
              Safety Hazards Caught &amp; Mitigation Status
            </h2>
            <div className="overflow-x-auto rounded-md border border-white/[0.08]">
              <table className="print-table w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#090A0D]">
                    <th className="label-mono px-3 py-2">Severity</th>
                    <th className="label-mono px-3 py-2">Hazard</th>
                    <th className="label-mono px-3 py-2">Affected Pins</th>
                    <th className="label-mono px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {blueprint.hazards.map((h) => {
                    const done = resolvedHazardIds.includes(h.id);
                    return (
                      <tr key={h.id}>
                        <td className="px-3 py-2 text-[11.5px] capitalize text-[#868E9C]">
                          {h.severity}
                        </td>
                        <td className="px-3 py-2 font-medium text-[#F4F6F9]">
                          {h.title}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-[#00D4FF]">
                          {h.affectedPins}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10.5px] ${
                              done
                                ? "print-badge-pass border-[#10B981]/35 text-[#10B981]"
                                : h.severity === "critical"
                                  ? "print-badge-crit border-[#EF4444]/35 text-[#EF4444]"
                                  : "print-badge-warn border-[#F59E0B]/35 text-[#F59E0B]"
                            }`}
                          >
                            {done && <CheckCircle2 className="h-3 w-3" />}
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

        {/* Instructor Remarks & Signature Block */}
        <div>
          <label
            htmlFor="instructor-notes"
            className="print-ink label-mono mb-1.5 block"
          >
            Instructor Remarks &amp; Sign-Off Notes
          </label>
          <textarea
            id="instructor-notes"
            rows={3}
            value={instructorNotes}
            onChange={(e) => setInstructorNotes(e.target.value)}
            placeholder="Record wiring inspection notes, multimeter continuity verification, or viva observations..."
            className="print-field input-clean w-full px-3.5 py-2.5 text-[13px]"
          />
        </div>

        <div className="grid grid-cols-1 gap-8 border-t border-white/[0.08] pt-5 sm:grid-cols-2">
          <div>
            <div className="h-9 border-b border-white/[0.2]" />
            <p className="print-muted label-mono mt-1.5">
              Student Signature
              {studentName.trim() ? ` · ${studentName.trim()}` : ""}
            </p>
          </div>
          <div>
            <div className="h-9 border-b border-white/[0.2]" />
            <p className="print-muted label-mono mt-1.5">
              Lab Instructor Sign-Off &amp; Date
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
