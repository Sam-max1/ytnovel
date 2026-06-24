/**
 * ytnovel — Projects API Route
 *
 * GET  /api/projects — List all projects for the authenticated user
 * POST /api/projects — Create a new book generation project
 *
 * POST flow:
 *   1. Validate YouTube URL
 *   2. Check user has sufficient credits
 *   3. Deduct credit (atomic via DB function)
 *   4. Create project row (status=pending)
 *   5. Trigger background job (Trigger.dev)
 *   6. Return project ID
 */

import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { tasks } from "@trigger.dev/sdk/v3";
import { supabaseAdmin, upsertUser, getUserCredits, deductCredits } from "@/lib/supabase";
import { isValidYouTubeUrl } from "@/lib/utils";
import { CREDITS_PER_JOB } from "@/lib/config";
import type { CreateProjectResponse } from "@/types";

// ============================================================================
// GET /api/projects
// ============================================================================

export async function GET(): Promise<NextResponse> {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { data: projects, error } = await supabaseAdmin
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("[GET /api/projects]", error);
    return NextResponse.json({ error: "Failed to fetch projects" }, { status: 500 });
  }

  return NextResponse.json({ projects });
}

// ============================================================================
// POST /api/projects
// ============================================================================

export async function POST(req: NextRequest): Promise<NextResponse> {
  const { userId, sessionClaims } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // Parse request body
  let body: { youtube_url?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { youtube_url } = body;

  // Validate YouTube URL
  if (!youtube_url || typeof youtube_url !== "string") {
    return NextResponse.json(
      { error: "youtube_url is required" },
      { status: 400 }
    );
  }

  if (!isValidYouTubeUrl(youtube_url)) {
    return NextResponse.json(
      { error: "Invalid YouTube URL. Please provide a full YouTube video link." },
      { status: 400 }
    );
  }

  // Ensure user exists in our DB (sync from Clerk)
  const userEmail =
    (sessionClaims?.email as string | undefined) ??
    `${userId}@ytnovel.user`;
  await upsertUser(userId, userEmail);

  // Check credits
  const credits = await getUserCredits(userId);
  if (credits === null || credits < CREDITS_PER_JOB) {
    return NextResponse.json(
      {
        error: `Insufficient credits. You need ${CREDITS_PER_JOB} credit to generate a book. Please purchase more credits.`,
        credits_remaining: credits ?? 0,
      },
      { status: 402 }
    );
  }

  // Deduct credit atomically
  const deducted = await deductCredits(userId, CREDITS_PER_JOB);
  if (!deducted) {
    return NextResponse.json(
      { error: "Credit deduction failed. Please try again." },
      { status: 409 }
    );
  }

  // Create project row
  const { data: project, error: projectError } = await supabaseAdmin
    .from("projects")
    .insert({
      user_id: userId,
      source_url: youtube_url,
      status: "pending",
      status_message: "Queued for processing...",
      progress_pct: 0,
    })
    .select()
    .single();

  if (projectError || !project) {
    // Refund credit if project creation failed
    await supabaseAdmin.rpc("add_credits", {
      p_user_id: userId,
      p_amount: CREDITS_PER_JOB,
    });
    console.error("[POST /api/projects] Project insert failed:", projectError);
    return NextResponse.json(
      { error: "Failed to create project. Credit has been refunded." },
      { status: 500 }
    );
  }

  // Trigger background job (non-blocking — returns immediately)
  try {
    await tasks.trigger("book-generation", {
      project_id: project.id,
      user_id: userId,
      youtube_url,
    });
  } catch (triggerErr) {
    // Refund credit if Trigger.dev fails
    await supabaseAdmin.rpc("add_credits", {
      p_user_id: userId,
      p_amount: CREDITS_PER_JOB,
    });
    await supabaseAdmin
      .from("projects")
      .update({ status: "failed", status_message: "Failed to queue job. Please try again." })
      .eq("id", project.id);
    console.error("[POST /api/projects] Trigger.dev failed:", triggerErr);
    return NextResponse.json(
      { error: "Failed to start processing. Credit has been refunded. Please try again." },
      { status: 503 }
    );
  }

  // Update project status to processing
  await supabaseAdmin
    .from("projects")
    .update({ status: "processing", status_message: "Starting pipeline..." })
    .eq("id", project.id);

  // Get updated credit count for response
  const updatedCredits = await getUserCredits(userId);

  const response: CreateProjectResponse = {
    project_id: project.id,
    status: "processing",
    credits_remaining: updatedCredits ?? 0,
  };

  return NextResponse.json(response, { status: 201 });
}
