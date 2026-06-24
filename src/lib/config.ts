/**
 * ytnovel — Centralized Configuration
 *
 * All application constants, environment variable access, and tier definitions.
 * Never hardcode values elsewhere — import from here.
 */

import type { CreditTier } from "@/types";

// ============================================================================
// Environment Variables — validated at startup
// ============================================================================

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

// Supabase
export const SUPABASE_URL = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
export const SUPABASE_ANON_KEY = requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
export const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
export const SUPABASE_STORAGE_BUCKET = optionalEnv("SUPABASE_STORAGE_BUCKET", "ytnovel-manuscripts");

// AI Providers
export const GEMINI_API_KEY = process.env.GEMINI_API_KEY ?? "";
export const OPENAI_API_KEY = process.env.OPENAI_API_KEY ?? "";

// AI Models
export const OUTLINER_MODEL = optionalEnv("OUTLINER_MODEL", "gemini-2.5-flash-preview-05-20");
export const DRAFTER_MODEL = optionalEnv("DRAFTER_MODEL", "gemini-2.5-pro-preview-06-05");
export const HUMANIZER_MODEL = optionalEnv("HUMANIZER_MODEL", "gemini-2.5-flash-preview-05-20");
export const DRAFTER_FALLBACK_MODEL = optionalEnv("DRAFTER_FALLBACK_MODEL", "gpt-4o-mini");

// Stripe
export const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY ?? "";
export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? "";
export const STRIPE_PRICE_STUDIO = process.env.STRIPE_PRICE_STUDIO ?? "";
export const STRIPE_PRICE_AGENCY = process.env.STRIPE_PRICE_AGENCY ?? "";
export const STRIPE_PRICE_PRO = process.env.STRIPE_PRICE_PRO ?? "";

// App
export const APP_URL = optionalEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");

// ============================================================================
// Pipeline Configuration
// ============================================================================

/** Credits required per book generation job */
export const CREDITS_PER_JOB = parseInt(optionalEnv("CREDITS_PER_JOB", "1"), 10);

/** Maximum allowed YouTube video duration (2 hours) */
export const MAX_VIDEO_DURATION_SECONDS = parseInt(
  optionalEnv("MAX_VIDEO_DURATION_SECONDS", "7200"),
  10
);

/** Target word count per drafted chapter */
export const CHAPTER_TARGET_WORDS = parseInt(
  optionalEnv("CHAPTER_TARGET_WORDS", "2000"),
  10
);

/** Words per estimated page (standard trade paperback) */
export const WORDS_PER_PAGE = 250;

/** Minimum transcript length to proceed (characters) */
export const MIN_TRANSCRIPT_LENGTH = 500;

/** Maximum chapters the outliner should produce */
export const MAX_CHAPTERS = 20;

/** Minimum chapters required */
export const MIN_CHAPTERS = 3;

// ============================================================================
// Polling Configuration
// ============================================================================

/** UI polling interval for project status (milliseconds) */
export const POLL_INTERVAL_MS = 3000;

// ============================================================================
// Credit Tiers — Pricing Table Definition
// ============================================================================

export const CREDIT_TIERS: CreditTier[] = [
  {
    id: "free",
    name: "Free",
    price_usd: 0,
    credits: 1,
    features: [
      "1 book generation credit",
      "Gemini Flash quality",
      "Standard PDF output",
      "Community support",
    ],
    highlighted: false,
    stripe_price_id: null,
  },
  {
    id: "studio",
    name: "Studio",
    price_usd: 19,
    credits: 10,
    features: [
      "10 book generation credits",
      "Gemini Pro quality drafting",
      "Anti-AI Humanizer Engine",
      "KDP-ready PDF formatting",
      "Email support",
    ],
    highlighted: true, // Most popular
    stripe_price_id: STRIPE_PRICE_STUDIO,
  },
  {
    id: "agency",
    name: "Agency",
    price_usd: 49,
    credits: 30,
    features: [
      "30 book generation credits",
      "Priority Gemini Pro queue",
      "Anti-AI Humanizer Engine",
      "KDP-ready PDF formatting",
      "Priority email support",
      "Bulk URL processing",
    ],
    highlighted: false,
    stripe_price_id: STRIPE_PRICE_AGENCY,
  },
  {
    id: "pro",
    name: "Pro",
    price_usd: 99,
    credits: 100,
    features: [
      "100 book generation credits",
      "Gemini Pro + OpenAI hybrid",
      "Anti-AI Humanizer Engine",
      "KDP-ready PDF formatting",
      "Custom book metadata",
      "Dedicated Slack support",
      "API access (coming soon)",
    ],
    highlighted: false,
    stripe_price_id: STRIPE_PRICE_PRO,
  },
];

// ============================================================================
// Progress Step Definitions (for the UI Status Tracker)
// ============================================================================

export interface PipelineStep {
  id: string;
  label: string;
  description: string;
  progress_start: number; // 0–100
  progress_end: number; // 0–100
}

export const PIPELINE_STEPS: PipelineStep[] = [
  {
    id: "transcript",
    label: "Fetching transcript",
    description: "Retrieving captions from YouTube...",
    progress_start: 0,
    progress_end: 10,
  },
  {
    id: "outline",
    label: "Structuring chapters",
    description: "AI outliner mapping your content into chapters...",
    progress_start: 10,
    progress_end: 25,
  },
  {
    id: "draft",
    label: "Drafting manuscript",
    description: "Expanding each chapter into full prose...",
    progress_start: 25,
    progress_end: 70,
  },
  {
    id: "humanize",
    label: "Applying humanizer engine",
    description: "Removing AI markers, tuning voice and cadence...",
    progress_start: 70,
    progress_end: 88,
  },
  {
    id: "pdf",
    label: "Generating PDF",
    description: "Formatting manuscript into KDP-ready document...",
    progress_start: 88,
    progress_end: 98,
  },
  {
    id: "upload",
    label: "Uploading manuscript",
    description: "Saving your book to secure storage...",
    progress_start: 98,
    progress_end: 100,
  },
];
