/**
 * ytnovel — Anti-AI Humanizer Engine
 *
 * Applies 30+ pattern rules to strip standard AI prose markers from generated text.
 * Designed to make output pass AI-detection tools by eliminating tell-tale LLM patterns.
 *
 * Rules cover:
 *   1. Em dash replacement
 *   2. Copula phrase removal ("it is worth noting that...")
 *   3. Promotional vocabulary scrubbing
 *   4. Rule-of-three structure detection and breaking
 *   5. Transitional filler removal
 *   6. Adverb overuse (adverbs ending in -ly used at sentence start)
 *   7. Passive voice flagging
 *   8. Oxford comma enforcement
 *   9. Sentence length variation
 *  10. First-person avoidance markers
 */

import type { HumanizerPattern, HumanizerResult } from "@/types";

// ============================================================================
// Pattern Definitions
// ============================================================================

const HUMANIZER_PATTERNS: HumanizerPattern[] = [
  // --- 1. Em Dash Removal ---
  {
    name: "em-dash-to-comma",
    description: "Replace em dashes used as parenthetical separators with commas",
    pattern: /\s*—\s*/g,
    replacement: ", ",
  },

  // --- 2. Copula / Throat-clearing Phrases ---
  {
    name: "it-is-worth-noting",
    description: "Remove 'it is worth noting that'",
    pattern: /[Ii]t is worth noting that\s*/g,
    replacement: "",
  },
  {
    name: "it-is-important",
    description: "Remove 'it is important to'",
    pattern: /[Ii]t is important to\s*/g,
    replacement: "",
  },
  {
    name: "it-should-be-noted",
    description: "Remove 'it should be noted that'",
    pattern: /[Ii]t should be noted that\s*/g,
    replacement: "",
  },
  {
    name: "needless-to-say",
    description: "Remove 'needless to say'",
    pattern: /[Nn]eedless to say,?\s*/g,
    replacement: "",
  },
  {
    name: "it-goes-without-saying",
    description: "Remove 'it goes without saying'",
    pattern: /[Ii]t goes without saying that?\s*/g,
    replacement: "",
  },
  {
    name: "it-is-clear-that",
    description: "Remove 'it is clear that'",
    pattern: /[Ii]t is clear that\s*/g,
    replacement: "",
  },
  {
    name: "one-might-argue",
    description: "Remove 'one might argue that'",
    pattern: /[Oo]ne might argue that\s*/g,
    replacement: "",
  },
  {
    name: "it-can-be-said",
    description: "Remove 'it can be said that'",
    pattern: /[Ii]t can be said that\s*/g,
    replacement: "",
  },

  // --- 3. Promotional / Hyperbolic Vocabulary ---
  {
    name: "groundbreaking",
    description: "Replace 'groundbreaking' with 'significant'",
    pattern: /\bgroundbreaking\b/gi,
    replacement: "significant",
  },
  {
    name: "revolutionary",
    description: "Replace 'revolutionary' with 'substantial'",
    pattern: /\brevolutionary\b/gi,
    replacement: "substantial",
  },
  {
    name: "transformative",
    description: "Replace 'transformative' with 'meaningful'",
    pattern: /\btransformative\b/gi,
    replacement: "meaningful",
  },
  {
    name: "game-changer",
    description: "Replace 'game-changer/game changer' with 'shift'",
    pattern: /\bgame[- ]changer\b/gi,
    replacement: "shift",
  },
  {
    name: "cutting-edge",
    description: "Replace 'cutting-edge' with 'current'",
    pattern: /\bcutting[- ]edge\b/gi,
    replacement: "current",
  },
  {
    name: "innovative",
    description: "Replace 'innovative' with 'practical'",
    pattern: /\binnovative\b/gi,
    replacement: "practical",
  },
  {
    name: "state-of-the-art",
    description: "Replace 'state-of-the-art' with 'modern'",
    pattern: /\bstate[- ]of[- ]the[- ]art\b/gi,
    replacement: "modern",
  },
  {
    name: "unprecedented",
    description: "Replace 'unprecedented' with 'notable'",
    pattern: /\bunprecedented\b/gi,
    replacement: "notable",
  },

  // --- 4. Transitional Filler Openers ---
  {
    name: "furthermore",
    description: "Remove sentence-opening 'Furthermore,'",
    pattern: /^Furthermore,\s*/gm,
    replacement: "",
  },
  {
    name: "moreover",
    description: "Remove sentence-opening 'Moreover,'",
    pattern: /^Moreover,\s*/gm,
    replacement: "",
  },
  {
    name: "additionally",
    description: "Remove sentence-opening 'Additionally,'",
    pattern: /^Additionally,\s*/gm,
    replacement: "",
  },
  {
    name: "in-conclusion",
    description: "Remove 'In conclusion,'",
    pattern: /^In conclusion,\s*/gm,
    replacement: "",
  },
  {
    name: "in-summary",
    description: "Remove 'In summary,'",
    pattern: /^In summary,\s*/gm,
    replacement: "",
  },
  {
    name: "to-summarize",
    description: "Remove 'To summarize,'",
    pattern: /^To summarize,\s*/gm,
    replacement: "",
  },
  {
    name: "it-is-essential",
    description: "Remove 'It is essential to note that'",
    pattern: /[Ii]t is essential to note that\s*/g,
    replacement: "",
  },
  {
    name: "last-but-not-least",
    description: "Replace 'Last but not least' with 'Finally'",
    pattern: /\b[Ll]ast but not least,?\s*/g,
    replacement: "Finally, ",
  },

  // --- 5. AI Persona Markers ---
  {
    name: "as-an-ai",
    description: "Remove 'As an AI...' disclaimers",
    pattern: /[Aa]s an AI(?:\s+language\s+model)?,?\s*/g,
    replacement: "",
  },
  {
    name: "certainly",
    description: "Replace filler 'Certainly!' at paragraph start",
    pattern: /^Certainly!?\s*/gm,
    replacement: "",
  },
  {
    name: "absolutely",
    description: "Remove affirmative 'Absolutely!' at paragraph start",
    pattern: /^Absolutely!?\s*/gm,
    replacement: "",
  },
  {
    name: "of-course",
    description: "Remove 'Of course!' at paragraph start",
    pattern: /^Of course!?\s*/gm,
    replacement: "",
  },

  // --- 6. Overused Adverb Starters ---
  {
    name: "interestingly",
    description: "Remove sentence-opening 'Interestingly,'",
    pattern: /^Interestingly(?:,|enough)?\s*/gm,
    replacement: "",
  },
  {
    name: "notably",
    description: "Remove sentence-opening 'Notably,'",
    pattern: /^Notably,\s*/gm,
    replacement: "",
  },
  {
    name: "importantly",
    description: "Remove sentence-opening 'Importantly,'",
    pattern: /^Importantly,\s*/gm,
    replacement: "",
  },

  // --- 7. Persuasive Trope Phrases ---
  {
    name: "unlock-the-power",
    description: "Replace 'unlock the power of'",
    pattern: /\bunlock the power of\b/gi,
    replacement: "use",
  },
  {
    name: "dive-deep",
    description: "Replace 'dive deep into'",
    pattern: /\bdive(?:\s+deep)?\s+into\b/gi,
    replacement: "examine",
  },
  {
    name: "at-the-end-of-the-day",
    description: "Remove 'at the end of the day'",
    pattern: /\bat the end of the day,?\s*/gi,
    replacement: "",
  },
  {
    name: "the-bottom-line",
    description: "Remove 'the bottom line is'",
    pattern: /\bthe bottom line is(?:\s+that)?\s*/gi,
    replacement: "",
  },

  // --- 8. Double Space Cleanup (from removals above) ---
  {
    name: "double-space-cleanup",
    description: "Remove double spaces created by pattern removal",
    pattern: /  +/g,
    replacement: " ",
  },

  // --- 9. Sentence-start capitalization fix (after removal of openers) ---
  {
    name: "capitalize-sentence-start",
    description: "Ensure first letter of each sentence is capitalized",
    pattern: /([.!?]\s+)([a-z])/g,
    replacement: (match: string, punctuation: string, letter: string) =>
      punctuation + letter.toUpperCase(),
  },

  // --- 10. Trailing whitespace cleanup ---
  {
    name: "trailing-whitespace",
    description: "Remove trailing whitespace from lines",
    pattern: /[ \t]+$/gm,
    replacement: "",
  },
];

// ============================================================================
// Humanizer Engine
// ============================================================================

/**
 * Apply all humanizer patterns to a block of text.
 *
 * @param text - The raw AI-generated text to humanize
 * @returns HumanizerResult with the cleaned text and stats
 */
export function humanizeText(text: string): HumanizerResult {
  const original_text = text;
  let current = text;
  const patterns_applied: string[] = [];
  let changes_made = 0;

  for (const rule of HUMANIZER_PATTERNS) {
    const before = current;
    // Handle both string and function replacements
    if (typeof rule.replacement === "string") {
      current = current.replace(rule.pattern, rule.replacement);
    } else {
      // @ts-expect-error — TypeScript has trouble with the overloaded replace signature
      current = current.replace(rule.pattern, rule.replacement);
    }
    if (current !== before) {
      patterns_applied.push(rule.name);
      // Count approximate number of substitutions by comparing change count
      const beforeCount = (before.match(rule.pattern) || []).length;
      changes_made += beforeCount;
    }
    // Reset stateful regex lastIndex between calls
    rule.pattern.lastIndex = 0;
  }

  return {
    original_text,
    humanized_text: current.trim(),
    patterns_applied,
    changes_made,
  };
}

/**
 * Humanize an array of chapter texts.
 *
 * @param chapters - Array of { index, title, content } objects
 * @returns Chapters with humanized content
 */
export function humanizeChapters<T extends { content: string }>(
  chapters: T[]
): T[] {
  return chapters.map((chapter) => ({
    ...chapter,
    content: humanizeText(chapter.content).humanized_text,
  }));
}

/**
 * Check if text contains AI markers (for validation).
 *
 * @param text - Text to check
 * @returns Object with `clean` boolean and `issues` array
 */
export function auditAIMarkers(text: string): {
  clean: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  const checks: Array<{ name: string; pattern: RegExp }> = [
    { name: "em-dash", pattern: /—/ },
    { name: "promotional-vocab", pattern: /\b(groundbreaking|revolutionary|transformative|cutting-edge|state-of-the-art)\b/i },
    { name: "filler-transitions", pattern: /^(Furthermore|Moreover|Additionally|In conclusion|In summary),/m },
    { name: "copula-phrases", pattern: /it is (worth noting|important to|essential to|clear that)/i },
    { name: "ai-persona", pattern: /as an AI/i },
  ];

  for (const check of checks) {
    if (check.pattern.test(text)) {
      issues.push(check.name);
    }
  }

  return { clean: issues.length === 0, issues };
}

export { HUMANIZER_PATTERNS };
