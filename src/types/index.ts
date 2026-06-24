/**
 * ytnovel — Shared TypeScript Types
 *
 * Central type definitions for the entire application.
 * All database models, agent types, and API shapes are defined here.
 */

// ============================================================================
// Database Models
// ============================================================================

/** User record from Supabase — synced from Clerk */
export interface User {
  id: string; // UUID — maps to Clerk user ID
  email: string;
  credits: number;
  created_at: string; // ISO 8601 timestamp
}

/** Project status lifecycle */
export type ProjectStatus = "pending" | "processing" | "completed" | "failed";

/** A ytnovel project (one YouTube video → one book) */
export interface Project {
  id: string; // UUID
  user_id: string; // FK → users.id
  source_url: string; // Original YouTube URL
  title: string | null; // Book title (set after outlining)
  status: ProjectStatus;
  status_message: string | null; // Granular progress message
  progress_pct: number; // 0–100
  chapter_count: number | null; // Set after outlining
  word_count: number | null; // Set after compilation
  output_url: string | null; // Supabase Storage URL for the PDF
  error_message: string | null; // Set on failure
  created_at: string;
  updated_at: string;
}

// ============================================================================
// AI Pipeline Types
// ============================================================================

/** A single chapter in the book outline */
export interface ChapterOutline {
  index: number;
  title: string;
  summary: string;
  key_points: string[];
  estimated_words: number;
}

/** Full book outline produced by the Outliner Agent */
export interface BookOutline {
  book_title: string;
  book_subtitle: string;
  introduction_summary: string;
  chapters: ChapterOutline[];
  conclusion_summary: string;
  target_audience: string;
  total_estimated_words: number;
}

/** A fully drafted and humanized chapter */
export interface Chapter {
  index: number;
  title: string;
  content: string; // Humanized prose
  word_count: number;
}

/** Final compiled manuscript ready for PDF generation */
export interface Manuscript {
  title: string;
  subtitle: string;
  author: string;
  chapters: Chapter[];
  introduction: string;
  conclusion: string;
  total_word_count: number;
  estimated_pages: number;
  source_url: string;
}

/** YouTube transcript segment */
export interface TranscriptSegment {
  text: string;
  offset: number; // milliseconds
  duration: number; // milliseconds
}

/** Result of transcript fetching */
export interface TranscriptResult {
  video_id: string;
  title: string;
  full_text: string; // Concatenated transcript
  segments: TranscriptSegment[];
  duration_seconds: number;
}

// ============================================================================
// API Request / Response Types
// ============================================================================

/** POST /api/projects request body */
export interface CreateProjectRequest {
  youtube_url: string;
}

/** POST /api/projects response */
export interface CreateProjectResponse {
  project_id: string;
  status: ProjectStatus;
  credits_remaining: number;
}

/** GET /api/projects/[id] response */
export interface ProjectStatusResponse {
  project: Project;
}

/** GET /api/health response */
export interface HealthResponse {
  status: "ok" | "degraded";
  timestamp: string;
  services: {
    supabase: "ok" | "error";
    trigger: "ok" | "error";
    gemini: "ok" | "error";
    openai: "ok" | "error";
  };
}

// ============================================================================
// Billing Types
// ============================================================================

/** Credit tier definition */
export interface CreditTier {
  id: "free" | "studio" | "agency" | "pro";
  name: string;
  price_usd: number; // 0 for free
  credits: number;
  features: string[];
  highlighted: boolean;
  stripe_price_id: string | null;
}

/** POST /api/billing/checkout request */
export interface CheckoutRequest {
  tier: "studio" | "agency" | "pro";
}

/** POST /api/billing/checkout response */
export interface CheckoutResponse {
  checkout_url: string;
}

// ============================================================================
// Trigger.dev Job Payload Types
// ============================================================================

/** Payload sent to the book-generation Trigger.dev task */
export interface BookGenerationPayload {
  project_id: string;
  user_id: string;
  youtube_url: string;
}

/** Progress update sent during the Trigger.dev task */
export interface PipelineProgressUpdate {
  project_id: string;
  status: ProjectStatus;
  status_message: string;
  progress_pct: number;
  title?: string;
  chapter_count?: number;
  word_count?: number;
  output_url?: string;
  error_message?: string;
}

// ============================================================================
// Humanizer Types
// ============================================================================

/** A single humanizer pattern rule */
export interface HumanizerPattern {
  name: string;
  description: string;
  pattern: RegExp;
  replacement: string | ((match: string, ...args: string[]) => string);
}

/** Result of running the humanizer */
export interface HumanizerResult {
  original_text: string;
  humanized_text: string;
  patterns_applied: string[];
  changes_made: number;
}
