import { connection } from "next/server";
import { collectApiKeys } from "@/lib/gemini-server";

export async function GET(request: Request) {
  await connection();

  const keys = collectApiKeys(request);
  return Response.json({
    configured: keys.length > 0,
    keyCount: keys.length,
    architectModel: process.env.GEMINI_ARCHITECT_MODEL || "gemini-2.5-flash",
    liveModel: process.env.GEMINI_LIVE_MODEL || "gemini-2.5-flash",
    fallbackModel: process.env.GEMINI_FALLBACK_MODEL || "gemini-2.5-flash-lite",
  });
}
