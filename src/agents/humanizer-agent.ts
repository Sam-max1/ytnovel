/**
 * ytnovel — Humanizer Agent
 *
 * Two-pass humanization pipeline:
 *   Pass 1: Apply regex/string pattern rules from humanizer.ts (deterministic)
 *   Pass 2: LLM re-write pass with explicit "no AI markers" persona (Gemini Flash)
 *
 * After both passes, the text is audited with auditAIMarkers() to validate cleanliness.
 */

import { GoogleGenerativeAI } from "@google/generative-ai";
import { GEMINI_API_KEY, HUMANIZER_MODEL } from "@/lib/config";
import { humanizeText, auditAIMarkers } from "@/lib/humanizer";
import { withRetry } from "@/lib/utils";
import type { Chapter } from "@/types";

// ============================================================================
// LLM Humanizer System Prompt
// ============================================================================

const HUMANIZER_SYSTEM_PROMPT = `You are a copy editor who specializes in making AI-generated text read as naturally human-written prose.

Your task: Rewrite the provided text to sound like it was written by a knowledgeable human author. Keep all the factual content and structure intact, but change the phrasing and voice.

STRICT PROHIBITIONS — any of these will cause rejection:
- Em dashes (—) — replace with commas, semicolons, or colons
- Sentence-starting transitions: "Furthermore," "Moreover," "Additionally," "In conclusion," "In summary," "Notably," "Importantly," "Interestingly"
- Throat-clearing phrases: "It is worth noting that," "It is important to note," "It should be noted that"
- Promotional words: groundbreaking, revolutionary, transformative, cutting-edge, game-changer, innovative, unprecedented
- AI disclaimer phrases: "As an AI...", "Certainly!", "Absolutely!", "Of course!"
- Rule-of-three lists unless genuinely necessary
- Passive voice overuse

PRESERVE:
- All factual content, statistics, examples, and specific details
- Paragraph structure (keep the same number of paragraphs)
- Approximate word count (±15%)
- Any direct quotes or attributed statements

IMPROVE:
- Vary sentence length and rhythm
- Use concrete, specific language over abstractions
- Prefer active voice
- Use natural transitions (because, since, which means, this leads to)

Return ONLY the rewritten text. No preamble, no explanation.`;

// ============================================================================
// Humanizer Agent
// ============================================================================

export class HumanizerAgentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HumanizerAgentError";
  }
}

/**
 * Apply the two-pass humanizer to a single chapter's content.
 *
 * Pass 1: Deterministic pattern scrubbing
 * Pass 2: LLM natural voice rewrite
 * Audit: Validate no AI markers remain
 *
 * @param chapter - Chapter with drafted content
 * @returns Chapter with humanized content
 */
export async function humanizeChapter(chapter: Chapter): Promise<Chapter> {
  // --- Pass 1: Deterministic pattern scrubbing ---
  const pass1Result = humanizeText(chapter.content);
  let currentContent = pass1Result.humanized_text;

  // --- Pass 2: LLM natural voice rewrite ---
  if (GEMINI_API_KEY) {
    try {
      currentContent = await withRetry(
        () => runLLMHumanizerPass(currentContent),
        2,
        1500
      );
    } catch (err) {
      // Pass 2 failure is non-fatal — Pass 1 is sufficient for basic quality
      console.warn(
        `[humanizer] LLM pass 2 failed for chapter ${chapter.index + 1}, using pass 1 only:`,
        err
      );
    }
  }

  // --- Audit: Check for remaining AI markers ---
  const audit = auditAIMarkers(currentContent);
  if (!audit.clean) {
    // Run Pass 1 again on the LLM output if markers leaked back in
    const repass = humanizeText(currentContent);
    currentContent = repass.humanized_text;
    console.warn(
      `[humanizer] Re-ran Pass 1 to clean LLM-reintroduced markers: ${audit.issues.join(", ")}`
    );
  }

  return {
    ...chapter,
    content: currentContent,
  };
}

/**
 * LLM rewrite pass via Gemini Flash for natural voice.
 */
async function runLLMHumanizerPass(text: string): Promise<string> {
  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({
    model: HUMANIZER_MODEL,
    systemInstruction: HUMANIZER_SYSTEM_PROMPT,
    generationConfig: {
      temperature: 0.6,
      topP: 0.85,
      maxOutputTokens: 8192,
    },
  });

  const result = await model.generateContent(
    `Please rewrite this text according to your instructions:\n\n${text}`
  );
  const output = result.response.text().trim();

  if (!output || output.length < text.length * 0.5) {
    throw new HumanizerAgentError("LLM humanizer returned suspiciously short output.");
  }
  return output;
}

/**
 * Humanize all chapters sequentially.
 * Calls onProgress after each chapter.
 */
export async function humanizeAllChapters(
  chapters: Chapter[],
  onProgress?: (chapterIndex: number, total: number) => void
): Promise<Chapter[]> {
  const humanized: Chapter[] = [];
  for (const chapter of chapters) {
    const result = await humanizeChapter(chapter);
    humanized.push(result);
    onProgress?.(chapter.index + 1, chapters.length);
  }
  return humanized;
}
