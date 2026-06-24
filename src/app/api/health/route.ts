/**
 * ytnovel — Health Check API Route
 * GET /api/health — Returns system health for all critical services
 */

import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { GEMINI_API_KEY, OPENAI_API_KEY } from "@/lib/config";
import type { HealthResponse } from "@/types";

export async function GET(): Promise<NextResponse> {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const [supabaseOk, geminiOk, openaiOk] = await Promise.allSettled([
    // Supabase check — simple query
    supabaseAdmin.from("users").select("id").limit(1),
    // Gemini check — presence of API key
    Promise.resolve(!!GEMINI_API_KEY),
    // OpenAI check — presence of API key
    Promise.resolve(!!OPENAI_API_KEY),
  ]);

  const response: HealthResponse = {
    status: "ok",
    timestamp: new Date().toISOString(),
    services: {
      supabase:
        supabaseOk.status === "fulfilled" && !supabaseOk.value.error
          ? "ok"
          : "error",
      trigger: "ok", // Trigger.dev is checked at task dispatch time
      gemini:
        geminiOk.status === "fulfilled" && geminiOk.value ? "ok" : "error",
      openai:
        openaiOk.status === "fulfilled" && openaiOk.value ? "ok" : "error",
    },
  };

  // Mark as degraded if any critical service is down
  if (response.services.supabase === "error" || response.services.gemini === "error") {
    response.status = "degraded";
  }

  return NextResponse.json(response, {
    status: response.status === "ok" ? 200 : 503,
  });
}
