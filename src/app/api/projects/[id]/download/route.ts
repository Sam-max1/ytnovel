/**
 * ytnovel — Project Download API Route
 * GET /api/projects/[id]/download — Generate a signed Supabase Storage URL
 *
 * Returns a 1-hour signed URL for the completed project's PDF.
 * Only accessible by the project owner.
 */

import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { SUPABASE_STORAGE_BUCKET } from "@/lib/config";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(
  _req: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { id } = await params;

  // Verify project exists and belongs to user
  const { data: project, error: projectError } = await supabaseAdmin
    .from("projects")
    .select("id, user_id, status, output_url, title")
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (projectError || !project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  if (project.status !== "completed" || !project.output_url) {
    return NextResponse.json(
      { error: "Book is not ready for download yet" },
      { status: 409 }
    );
  }

  // Generate signed URL (1 hour expiry)
  const storagePath = `${id}/manuscript.pdf`;
  const { data: signedData, error: signedError } = await supabaseAdmin.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .createSignedUrl(storagePath, 3600); // 1 hour

  if (signedError || !signedData?.signedUrl) {
    // Fall back to public URL if signing fails
    return NextResponse.json({ download_url: project.output_url });
  }

  return NextResponse.json({
    download_url: signedData.signedUrl,
    expires_in: 3600,
    filename: `${(project.title ?? "ytnovel-book").replace(/[^a-z0-9]/gi, "-").toLowerCase()}.pdf`,
  });
}
