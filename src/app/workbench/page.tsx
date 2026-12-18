import React, { Suspense } from "react";
import { StudioShell } from "@/components/studio/studio-shell";

export default function LegacyWorkbenchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#050608] text-[13px] text-[#8D95A5]">
          Loading PinWise Studio...
        </div>
      }
    >
      <StudioShell />
    </Suspense>
  );
}
