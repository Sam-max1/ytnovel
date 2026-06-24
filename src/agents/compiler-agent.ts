/**
 * ytnovel — Compiler Agent
 *
 * Merges all humanized chapters into a final Manuscript object,
 * generates the PDF, uploads to Supabase Storage, and returns the public URL.
 */

import { supabaseAdmin } from "@/lib/supabase";
import { generateManuscriptPDF } from "@/lib/pdf-generator";
import { totalWordCount, estimatePages } from "@/lib/utils";
import { SUPABASE_STORAGE_BUCKET, WORDS_PER_PAGE } from "@/lib/config";
import type { Chapter, BookOutline, Manuscript } from "@/types";

// ============================================================================
// Compiler Agent
// ============================================================================

export class CompilerAgentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CompilerAgentError";
  }
}

/**
 * Compile humanized chapters + outline into a final Manuscript.
 */
export function compileManuscript(
  outline: BookOutline,
  chapters: Chapter[],
  authorName: string = "Anonymous",
  sourceUrl: string = ""
): Manuscript {
  const sortedChapters = [...chapters].sort((a, b) => a.index - b.index);
  const wordCount = totalWordCount(sortedChapters);
  const estimatedPgs = estimatePages(wordCount, WORDS_PER_PAGE);

  return {
    title: outline.book_title,
    subtitle: outline.book_subtitle,
    author: authorName,
    chapters: sortedChapters,
    introduction: outline.introduction_summary,
    conclusion: outline.conclusion_summary,
    total_word_count: wordCount,
    estimated_pages: estimatedPgs,
    source_url: sourceUrl,
  };
}

/**
 * Generate the PDF from a manuscript and upload it to Supabase Storage.
 *
 * @param manuscript - Compiled manuscript object
 * @param projectId - Project ID for the storage path
 * @returns Public Supabase Storage URL for the generated PDF
 */
export async function generateAndUploadPDF(
  manuscript: Manuscript,
  projectId: string
): Promise<string> {
  // Generate PDF buffer
  let pdfBuffer: Buffer;
  try {
    pdfBuffer = await generateManuscriptPDF(manuscript);
  } catch (err) {
    throw new CompilerAgentError(
      `PDF generation failed: ${String(err)}`
    );
  }

  // Upload to Supabase Storage
  const fileName = `${projectId}/manuscript.pdf`;
  const { error: uploadError } = await supabaseAdmin.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .upload(fileName, pdfBuffer, {
      contentType: "application/pdf",
      upsert: true,
      cacheControl: "3600",
    });

  if (uploadError) {
    throw new CompilerAgentError(
      `Failed to upload PDF to storage: ${uploadError.message}`
    );
  }

  // Get the public URL
  const { data: urlData } = supabaseAdmin.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .getPublicUrl(fileName);

  if (!urlData?.publicUrl) {
    throw new CompilerAgentError("Failed to retrieve public URL for uploaded PDF.");
  }

  return urlData.publicUrl;
}

/**
 * Full compilation pipeline: compile manuscript → generate PDF → upload → return URL.
 */
export async function compileAndPublish(
  outline: BookOutline,
  chapters: Chapter[],
  projectId: string,
  authorName: string = "Anonymous",
  sourceUrl: string = ""
): Promise<{ manuscript: Manuscript; outputUrl: string }> {
  const manuscript = compileManuscript(outline, chapters, authorName, sourceUrl);
  const outputUrl = await generateAndUploadPDF(manuscript, projectId);
  return { manuscript, outputUrl };
}
