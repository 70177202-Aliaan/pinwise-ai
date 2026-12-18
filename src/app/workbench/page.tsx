import React, { Suspense } from "react";
import { StudioShell } from "@/components/studio/studio-shell";

export default function LegacyWorkbenchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#060709] text-[13px] text-[#8E95A2]">
          Loading PinWise Studio...
        </div>
      }
    >
      <StudioShell />
    </Suspense>
  );
}
