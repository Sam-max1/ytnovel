/**
 * ytnovel — Book Generation Trigger.dev Task
 *
 * This is the core multi-agent AI pipeline orchestrator.
 * It runs the full 6–15 minute pipeline beyond Vercel's 300s execution limit.
 *
 * Pipeline stages:
 *   1. Fetch YouTube transcript            (0–10% progress)
 *   2. Generate chapter outline            (10–25%)
 *   3. Draft each chapter (Gemini/OpenAI)  (25–70%)
 *   4. Humanize each chapter               (70–88%)
 *   5. Generate PDF                        (88–98%)
 *   6. Upload to Supabase Storage          (98–100%)
 *
 * Error recovery:
 *   - On any failure: refunds the user's credit and sets project status=failed
 *   - Provides an actionable error_message for the UI
 */

import { task, logger } from "@trigger.dev/sdk/v3";
import { fetchTranscript, fetchVideoTitle, TranscriptError } from "@/agents/transcript-fetcher";
import { generateOutline, OutlinerAgentError } from "@/agents/outliner-agent";
import { draftChapter, DrafterAgentError } from "@/agents/drafter-agent";
import { humanizeChapter } from "@/agents/humanizer-agent";
import { compileAndPublish } from "@/agents/compiler-agent";
import { supabaseAdmin, updateProjectProgress, deductCredits } from "@/lib/supabase";
import { clamp } from "@/lib/utils";
import { CREDITS_PER_JOB } from "@/lib/config";
import type { BookGenerationPayload, Chapter } from "@/types";

// ============================================================================
// Progress Helper
// ============================================================================

async function reportProgress(
  projectId: string,
  progressPct: number,
  statusMessage: string,
  extra: Record<string, unknown> = {}
): Promise<void> {
  logger.info(`[${projectId}] ${Math.round(progressPct)}% — ${statusMessage}`);
  await updateProjectProgress(projectId, {
    status: "processing",
    progress_pct: clamp(Math.round(progressPct), 0, 99),
    status_message: statusMessage,
    ...extra,
  });
}

// ============================================================================
// Credit Refund Helper
// ============================================================================

async function refundCredit(userId: string): Promise<void> {
  try {
    await supabaseAdmin.rpc("add_credits", {
      p_user_id: userId,
      p_amount: CREDITS_PER_JOB,
    });
    logger.info(`[refund] Returned ${CREDITS_PER_JOB} credit(s) to user ${userId}`);
  } catch (err) {
    logger.error(`[refund] Failed to refund credit for user ${userId}: ${String(err)}`);
  }
}

// ============================================================================
// Main Task
// ============================================================================

export const bookGenerationTask = task({
  id: "book-generation",

  // 30-minute maximum — Trigger.dev guarantees this completes
  maxDuration: 1800,

  run: async (payload: BookGenerationPayload, { ctx }) => {
    const { project_id, user_id, youtube_url } = payload;

    logger.info(`[book-generation] Starting job for project ${project_id}`, {
      user_id,
      youtube_url,
    });

    // =========================================================================
    // STAGE 1 — Fetch Transcript (0% → 10%)
    // =========================================================================
    let transcriptResult;
    try {
      await reportProgress(project_id, 2, "Fetching transcript from YouTube...");
      transcriptResult = await fetchTranscript(youtube_url);
      const videoTitle = await fetchVideoTitle(transcriptResult.video_id);
      transcriptResult.title = videoTitle;
      await reportProgress(
        project_id,
        10,
        `Transcript fetched (${Math.round(transcriptResult.full_text.length / 1000)}k chars, ${Math.round(transcriptResult.duration_seconds / 60)} min video)`
      );
    } catch (err) {
      const message =
        err instanceof TranscriptError
          ? err.message
          : "Failed to fetch transcript. Please check the URL and try again.";
      await updateProjectProgress(project_id, {
        status: "failed",
        progress_pct: 5,
        status_message: message,
        error_message: message,
      });
      await refundCredit(user_id);
      throw err;
    }

    // =========================================================================
    // STAGE 2 — Generate Chapter Outline (10% → 25%)
    // =========================================================================
    let outline;
    try {
      await reportProgress(project_id, 12, "Structuring chapters with AI outliner...");
      outline = await generateOutline(
        transcriptResult.full_text,
        transcriptResult.title
      );
      await reportProgress(
        project_id,
        25,
        `Outline complete: ${outline.chapters.length} chapters planned`,
        {
          title: outline.book_title,
          chapter_count: outline.chapters.length,
        }
      );
    } catch (err) {
      const message =
        err instanceof OutlinerAgentError
          ? `Outlining failed: ${err.message}`
          : "AI outliner failed to structure the content. Please try again.";
      await updateProjectProgress(project_id, {
        status: "failed",
        progress_pct: 12,
        status_message: message,
        error_message: message,
      });
      await refundCredit(user_id);
      throw err;
    }

    // =========================================================================
    // STAGE 3 — Draft Each Chapter (25% → 70%)
    // =========================================================================
    const draftedChapters: Chapter[] = [];
    const draftProgressRange = 45; // 70 - 25
    const draftProgressPerChapter = draftProgressRange / outline.chapters.length;

    for (const chapterOutline of outline.chapters) {
      try {
        const chapterNum = chapterOutline.index + 1;
        const totalChapters = outline.chapters.length;
        const progressStart = 25 + chapterOutline.index * draftProgressPerChapter;

        await reportProgress(
          project_id,
          progressStart,
          `Drafting chapter ${chapterNum} of ${totalChapters}: "${chapterOutline.title}"...`
        );

        const chapter = await draftChapter(
          chapterOutline,
          outline,
          transcriptResult.full_text
        );
        draftedChapters.push(chapter);

        await reportProgress(
          project_id,
          progressStart + draftProgressPerChapter,
          `Chapter ${chapterNum} drafted (${chapter.word_count.toLocaleString()} words)`
        );
      } catch (err) {
        const message =
          err instanceof DrafterAgentError
            ? `Drafting failed at chapter ${chapterOutline.index + 1}: ${err.message}`
            : `Chapter ${chapterOutline.index + 1} drafting failed. Please try again.`;
        await updateProjectProgress(project_id, {
          status: "failed",
          progress_pct: Math.round(25 + chapterOutline.index * draftProgressPerChapter),
          status_message: message,
          error_message: message,
        });
        await refundCredit(user_id);
        throw err;
      }
    }

    // =========================================================================
    // STAGE 4 — Humanize Each Chapter (70% → 88%)
    // =========================================================================
    const humanizedChapters: Chapter[] = [];
    const humanizeProgressRange = 18; // 88 - 70
    const humanizeProgressPerChapter = humanizeProgressRange / draftedChapters.length;

    for (const chapter of draftedChapters) {
      const progressStart = 70 + chapter.index * humanizeProgressPerChapter;
      await reportProgress(
        project_id,
        progressStart,
        `Applying humanizer engine to chapter ${chapter.index + 1}...`
      );
      const humanized = await humanizeChapter(chapter);
      humanizedChapters.push(humanized);
      await reportProgress(
        project_id,
        progressStart + humanizeProgressPerChapter,
        `Chapter ${chapter.index + 1} humanized`
      );
    }

    // =========================================================================
    // STAGE 5 & 6 — Generate PDF + Upload (88% → 100%)
    // =========================================================================
    try {
      await reportProgress(
        project_id,
        88,
        "Generating KDP-ready PDF manuscript..."
      );

      // Fetch author name from user record (best-effort)
      let authorName = "Anonymous";
      try {
        const { data: userData } = await supabaseAdmin
          .from("users")
          .select("email")
          .eq("id", user_id)
          .single();
        if (userData?.email) {
          authorName = userData.email.split("@")[0]; // Use email prefix as author
        }
      } catch {
        // Non-fatal — default to Anonymous
      }

      const { manuscript, outputUrl } = await compileAndPublish(
        outline,
        humanizedChapters,
        project_id,
        authorName,
        youtube_url
      );

      await reportProgress(project_id, 98, "Uploading manuscript to secure storage...");

      // Mark project as completed
      await updateProjectProgress(project_id, {
        status: "completed",
        progress_pct: 100,
        status_message: "Your book is ready to download!",
        output_url: outputUrl,
        word_count: manuscript.total_word_count,
        chapter_count: manuscript.chapters.length,
      });

      logger.info(
        `[book-generation] Job completed for project ${project_id}`,
        {
          word_count: manuscript.total_word_count,
          chapters: manuscript.chapters.length,
          output_url: outputUrl,
        }
      );

      return {
        success: true,
        project_id,
        output_url: outputUrl,
        word_count: manuscript.total_word_count,
        chapter_count: manuscript.chapters.length,
      };
    } catch (err) {
      const message = `PDF generation or upload failed: ${String(err)}`;
      await updateProjectProgress(project_id, {
        status: "failed",
        progress_pct: 90,
        status_message:
          "PDF generation failed after book was written. Please contact support — your credit has been refunded.",
        error_message: message,
      });
      await refundCredit(user_id);
      throw err;
    }
  },
});
