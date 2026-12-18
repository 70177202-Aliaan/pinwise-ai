import React, { Suspense } from "react";
import { StudioShell } from "@/components/studio/studio-shell";

export default function LegacyWorkbenchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#07080A] font-mono text-[12px] text-[#868E9C]">
          Loading PinWise Studio...
        </div>
      }
    >
      <StudioShell />
    </Suspense>
  );
}
