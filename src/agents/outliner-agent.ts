/**
 * ytnovel — Outliner Agent
 *
 * Calls Gemini 2.5 Flash to produce a structured JSON chapter outline
 * from a raw YouTube transcript.
 *
 * Output is a BookOutline with:
 *   - Book title and subtitle
 *   - Introduction and conclusion summaries
 *   - 3–20 chapters, each with title, summary, and key points
 *   - Target audience and estimated word count
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import { GEMINI_API_KEY, OUTLINER_MODEL, MAX_CHAPTERS, MIN_CHAPTERS } from "@/lib/config";
import { withRetry } from "@/lib/utils";
import type { BookOutline } from "@/types";

// ============================================================================
// System Prompt
// ============================================================================

const OUTLINER_SYSTEM_PROMPT = `You are an expert book editor and content architect specializing in converting educational video transcripts into structured book outlines.

Your task is to analyze a YouTube video transcript and produce a detailed, well-structured book outline that:
1. Captures the full educational value of the transcript
2. Organizes content into logical, progressive chapters
3. Identifies the most valuable insights for the target reader
4. Creates a title and subtitle suitable for Amazon KDP publication

Rules for chapter creation:
- Create between ${MIN_CHAPTERS} and ${MAX_CHAPTERS} chapters
- Each chapter should cover a distinct, self-contained topic
- Chapter length should match content density (some chapters may be longer than others)
- Do not create artificial chapters for padding
- Prefer clear, benefit-driven chapter titles (e.g., "The Three Pillars of..." not "Chapter Overview")

You MUST respond with valid JSON only. No markdown, no explanation, just the JSON object.`;

const OUTLINER_USER_PROMPT = (transcript: string, videoTitle: string) => `
Video Title: "${videoTitle}"

Transcript:
---
${transcript.slice(0, 80000)}
---

Produce a book outline for this transcript. Return ONLY this JSON structure:

{
  "book_title": "A compelling, marketable book title (4-8 words)",
  "book_subtitle": "A descriptive subtitle explaining the value (8-15 words)",
  "introduction_summary": "2-3 sentence overview for the book's introduction",
  "target_audience": "Who this book is for (1 sentence)",
  "total_estimated_words": 25000,
  "conclusion_summary": "2-3 sentence overview for the book's conclusion",
  "chapters": [
    {
      "index": 0,
      "title": "Chapter title",
      "summary": "What this chapter covers (2-3 sentences)",
      "key_points": ["Key insight 1", "Key insight 2", "Key insight 3"],
      "estimated_words": 2500
    }
  ]
}`;

// ============================================================================
// Outliner Agent
// ============================================================================

export class OutlinerAgentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OutlinerAgentError";
  }
}

/**
 * Generate a structured book outline from a transcript.
 *
 * @param transcript - Full concatenated transcript text
 * @param videoTitle - YouTube video title for context
 * @returns Structured BookOutline
 * @throws OutlinerAgentError on generation or parse failure
 */
export async function generateOutline(
  transcript: string,
  videoTitle: string
): Promise<BookOutline> {
  if (!GEMINI_API_KEY) {
    throw new OutlinerAgentError("GEMINI_API_KEY is not configured.");
  }

  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({
    model: OUTLINER_MODEL,
    systemInstruction: OUTLINER_SYSTEM_PROMPT,
    generationConfig: {
      temperature: 0.4, // Low temperature for structured, consistent output
      topP: 0.8,
      maxOutputTokens: 8192,
      responseMimeType: "application/json",
    },
  });

  const outline = await withRetry(async () => {
    const result = await model.generateContent(
      OUTLINER_USER_PROMPT(transcript, videoTitle)
    );
    const text = result.response.text();

    let parsed: BookOutline;
    try {
      parsed = JSON.parse(text) as BookOutline;
    } catch {
      // Try to extract JSON from wrapped text
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new OutlinerAgentError(
          "Outliner agent returned malformed JSON. Retrying..."
        );
      }
      parsed = JSON.parse(jsonMatch[0]) as BookOutline;
    }

    return parsed;
  }, 3);

  // Validate the outline structure
  validateOutline(outline);

  return outline;
}

function validateOutline(outline: BookOutline): void {
  if (!outline.book_title || typeof outline.book_title !== "string") {
    throw new OutlinerAgentError("Outline missing book_title.");
  }
  if (!Array.isArray(outline.chapters) || outline.chapters.length < MIN_CHAPTERS) {
    throw new OutlinerAgentError(
      `Outline has too few chapters (${outline.chapters?.length ?? 0}). Minimum is ${MIN_CHAPTERS}.`
    );
  }
  if (outline.chapters.length > MAX_CHAPTERS) {
    // Trim to max silently
    outline.chapters = outline.chapters.slice(0, MAX_CHAPTERS);
  }
  // Fix chapter indices
  outline.chapters = outline.chapters.map((ch, idx) => ({ ...ch, index: idx }));
}
