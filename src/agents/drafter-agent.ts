/**
 * ytnovel — Drafter Agent
 *
 * Expands each chapter outline into full prose using Gemini 2.5 Pro.
 * Falls back to gpt-4o-mini if Gemini fails after retries.
 *
 * Each chapter is drafted independently to avoid context window limits
 * and to allow for parallel processing in future iterations.
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import OpenAI from "openai";
import {
  GEMINI_API_KEY,
  OPENAI_API_KEY,
  DRAFTER_MODEL,
  DRAFTER_FALLBACK_MODEL,
  CHAPTER_TARGET_WORDS,
} from "@/lib/config";
import { withRetry, countWords } from "@/lib/utils";
import type { ChapterOutline, Chapter, BookOutline } from "@/types";

// ============================================================================
// System Prompt — strict anti-AI voice rules built into the prompt
// ============================================================================

const DRAFTER_SYSTEM_PROMPT = `You are a skilled human writer and subject matter expert. You write educational books with clarity, depth, and a natural voice.

MANDATORY WRITING RULES — violating these rules makes the output unusable:
1. NEVER use em dashes (—). Use commas, semicolons, or colons instead.
2. NEVER start a sentence with: "Furthermore," "Moreover," "Additionally," "In conclusion," "In summary," "Importantly," "Interestingly," "Notably,"
3. NEVER use: "groundbreaking," "revolutionary," "transformative," "cutting-edge," "game-changer," "state-of-the-art," "unprecedented," "innovative"
4. NEVER use throat-clearing phrases: "It is worth noting that," "It is important to," "It should be noted that," "It goes without saying," "Needless to say"
5. NEVER use rule-of-three lists unless they are naturally occurring in the source material
6. Write in active voice. Minimize passive constructions.
7. Vary sentence length. Mix short punchy sentences with longer explanatory ones.
8. Do not use meta-commentary about the chapter ("In this chapter, we will...")
9. Do not use promotional language or hype.
10. Write as if you are a knowledgeable friend explaining the topic — not a corporate content writer.

FORMATTING RULES:
- Use plain paragraphs only. No markdown headers, bullet points, or bold text.
- Separate paragraphs with a blank line.
- Target ${CHAPTER_TARGET_WORDS} words per chapter.
- Use concrete examples, analogies, and specific details to ground abstract concepts.`;

// ============================================================================
// Per-chapter prompts
// ============================================================================

const buildDrafterPrompt = (
  chapter: ChapterOutline,
  outline: BookOutline,
  transcriptExcerpt: string
): string => `
Book: "${outline.book_title}: ${outline.book_subtitle}"
Target Audience: ${outline.target_audience}
Chapter ${chapter.index + 1} of ${outline.chapters.length}: "${chapter.title}"
Chapter Summary: ${chapter.summary}
Key Points to Cover: ${chapter.key_points.join("; ")}

Relevant Transcript Excerpt:
---
${transcriptExcerpt}
---

Write the complete text of Chapter ${chapter.index + 1}: "${chapter.title}"
Target length: approximately ${chapter.estimated_words} words.
Write the chapter content directly. Do not write the chapter title — just the body text.
`;

// ============================================================================
// Drafter Agent — Gemini Primary
// ============================================================================

export class DrafterAgentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DrafterAgentError";
  }
}

/**
 * Extract a relevant excerpt from the transcript for a specific chapter.
 * Uses a simple proportional slicing strategy.
 */
function extractChapterExcerpt(
  fullTranscript: string,
  chapterIndex: number,
  totalChapters: number,
  excerptLength: number = 12000
): string {
  const chunkSize = Math.floor(fullTranscript.length / totalChapters);
  const start = Math.max(0, chapterIndex * chunkSize - 500);
  const end = Math.min(fullTranscript.length, start + chunkSize + 500);
  const excerpt = fullTranscript.slice(start, end);
  // Trim to excerptLength
  return excerpt.slice(0, excerptLength);
}

/**
 * Draft a single chapter using Gemini 2.5 Pro.
 */
async function draftWithGemini(
  chapter: ChapterOutline,
  outline: BookOutline,
  transcriptExcerpt: string
): Promise<string> {
  if (!GEMINI_API_KEY) {
    throw new DrafterAgentError("GEMINI_API_KEY is not configured.");
  }

  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({
    model: DRAFTER_MODEL,
    systemInstruction: DRAFTER_SYSTEM_PROMPT,
    generationConfig: {
      temperature: 0.7, // Higher for more natural, varied prose
      topP: 0.9,
      maxOutputTokens: 8192,
    },
  });

  const result = await model.generateContent(
    buildDrafterPrompt(chapter, outline, transcriptExcerpt)
  );
  return result.response.text().trim();
}

/**
 * Draft a single chapter using OpenAI gpt-4o-mini (fallback).
 */
async function draftWithOpenAI(
  chapter: ChapterOutline,
  outline: BookOutline,
  transcriptExcerpt: string
): Promise<string> {
  if (!OPENAI_API_KEY) {
    throw new DrafterAgentError("OPENAI_API_KEY is not configured for fallback.");
  }

  const client = new OpenAI({ apiKey: OPENAI_API_KEY });
  const completion = await client.chat.completions.create({
    model: DRAFTER_FALLBACK_MODEL,
    messages: [
      { role: "system", content: DRAFTER_SYSTEM_PROMPT },
      {
        role: "user",
        content: buildDrafterPrompt(chapter, outline, transcriptExcerpt),
      },
    ],
    temperature: 0.7,
    max_tokens: 4096,
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new DrafterAgentError("OpenAI fallback returned empty content.");
  }
  return content.trim();
}

// ============================================================================
// Public API
// ============================================================================

/**
 * Draft a single chapter, with Gemini primary and OpenAI fallback.
 *
 * @param chapter - ChapterOutline with title, summary, key points
 * @param outline - Full BookOutline for context
 * @param fullTranscript - Complete transcript for excerpt extraction
 * @returns Chapter with drafted content
 */
export async function draftChapter(
  chapter: ChapterOutline,
  outline: BookOutline,
  fullTranscript: string
): Promise<Chapter> {
  const transcriptExcerpt = extractChapterExcerpt(
    fullTranscript,
    chapter.index,
    outline.chapters.length
  );

  let content: string;

  try {
    content = await withRetry(
      () => draftWithGemini(chapter, outline, transcriptExcerpt),
      3,
      2000
    );
  } catch (geminiErr) {
    // Fallback to OpenAI gpt-4o-mini
    console.warn(
      `[drafter] Gemini failed for chapter ${chapter.index + 1}, falling back to OpenAI:`,
      geminiErr
    );
    try {
      content = await withRetry(
        () => draftWithOpenAI(chapter, outline, transcriptExcerpt),
        2,
        1000
      );
    } catch (openaiErr) {
      throw new DrafterAgentError(
        `Both Gemini and OpenAI failed to draft chapter ${chapter.index + 1}: ${String(openaiErr)}`
      );
    }
  }

  const word_count = countWords(content);

  return {
    index: chapter.index,
    title: chapter.title,
    content,
    word_count,
  };
}

/**
 * Draft all chapters sequentially (to avoid rate limits).
 * Calls onProgress callback after each chapter completes.
 */
export async function draftAllChapters(
  outline: BookOutline,
  fullTranscript: string,
  onProgress?: (chapterIndex: number, total: number) => void
): Promise<Chapter[]> {
  const chapters: Chapter[] = [];

  for (const chapterOutline of outline.chapters) {
    const chapter = await draftChapter(chapterOutline, outline, fullTranscript);
    chapters.push(chapter);
    onProgress?.(chapterOutline.index + 1, outline.chapters.length);
  }

  return chapters;
}
