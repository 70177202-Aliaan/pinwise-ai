import { buildFastModelChain, collectApiKeys } from "@/lib/gemini-server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const keys = collectApiKeys(request);
  const archChain = buildFastModelChain(
    process.env.GEMINI_ARCHITECT_MODEL,
    process.env.GEMINI_FALLBACK_MODEL
  );
  const liveChain = buildFastModelChain(
    process.env.GEMINI_LIVE_MODEL,
    process.env.GEMINI_FALLBACK_MODEL
  );
  return Response.json({
    configured: keys.length > 0,
    keyCount: keys.length,
    architectModel: archChain[0] || "gemini-3.5-flash-lite",
    liveModel: liveChain[0] || "gemini-3.5-flash-lite",
    fallbackModel: archChain[1] || "gemini-3.8-flash",
  });
}
