/**
 * ytnovel — Transcript Fetcher Agent
 *
 * Fetches and validates YouTube video transcripts.
 * Throws typed errors for actionable error messages in the UI.
 *
 * Error cases handled:
 *   - Invalid URL format
 *   - Video has no captions / captions disabled
 *   - Private or deleted video
 *   - Video too long (exceeds MAX_VIDEO_DURATION_SECONDS)
 *   - Network failure
 */

import { YoutubeTranscript, YoutubeTranscriptError } from "youtube-transcript";
import {
  extractYouTubeVideoId,
  isValidYouTubeUrl,
  formatDuration,
} from "@/lib/utils";
import { MIN_TRANSCRIPT_LENGTH, MAX_VIDEO_DURATION_SECONDS } from "@/lib/config";
import type { TranscriptResult, TranscriptSegment } from "@/types";

// ============================================================================
// Custom Error Types
// ============================================================================

export class TranscriptError extends Error {
  public readonly code:
    | "INVALID_URL"
    | "NO_CAPTIONS"
    | "VIDEO_TOO_LONG"
    | "PRIVATE_VIDEO"
    | "TRANSCRIPT_TOO_SHORT"
    | "NETWORK_ERROR";

  constructor(
    message: string,
    code: TranscriptError["code"]
  ) {
    super(message);
    this.name = "TranscriptError";
    this.code = code;
  }
}

// ============================================================================
// URL Validation
// ============================================================================

/**
 * Validate and extract the video ID from a YouTube URL.
 *
 * @throws TranscriptError with code 'INVALID_URL'
 */
function validateAndExtractVideoId(url: string): string {
  const trimmed = url.trim();
  if (!isValidYouTubeUrl(trimmed)) {
    throw new TranscriptError(
      `Invalid YouTube URL. Please paste a full YouTube video link (e.g., https://youtube.com/watch?v=...).`,
      "INVALID_URL"
    );
  }
  const videoId = extractYouTubeVideoId(trimmed);
  if (!videoId) {
    throw new TranscriptError(
      `Could not extract video ID from the URL. Check the link and try again.`,
      "INVALID_URL"
    );
  }
  return videoId;
}

// ============================================================================
// Transcript Fetcher
// ============================================================================

/**
 * Fetch the transcript for a YouTube video.
 *
 * @param youtubeUrl - Full YouTube URL
 * @returns TranscriptResult with concatenated text and segment data
 * @throws TranscriptError for all failure cases
 */
export async function fetchTranscript(youtubeUrl: string): Promise<TranscriptResult> {
  const videoId = validateAndExtractVideoId(youtubeUrl);

  let rawSegments: Array<{ text: string; offset: number; duration: number }>;

  try {
    const result = await YoutubeTranscript.fetchTranscript(videoId, {
      lang: "en",
    });
    rawSegments = result.map((seg) => ({
      text: seg.text,
      offset: seg.offset,
      duration: seg.duration,
    }));
  } catch (err) {
    if (err instanceof YoutubeTranscriptError) {
      const msg = err.message.toLowerCase();
      if (msg.includes("disabled") || msg.includes("no transcript")) {
        throw new TranscriptError(
          `This video does not have captions enabled. ytnovel requires a video with auto-generated or manual captions. Try a different video.`,
          "NO_CAPTIONS"
        );
      }
      if (msg.includes("private") || msg.includes("unavailable")) {
        throw new TranscriptError(
          `This video is private or unavailable. Please use a publicly accessible YouTube video.`,
          "PRIVATE_VIDEO"
        );
      }
    }
    throw new TranscriptError(
      `Failed to fetch transcript due to a network error. Please try again in a moment.`,
      "NETWORK_ERROR"
    );
  }

  if (rawSegments.length === 0) {
    throw new TranscriptError(
      `No transcript segments found. The video may not have captions enabled.`,
      "NO_CAPTIONS"
    );
  }

  // Calculate total duration from last segment
  const lastSegment = rawSegments[rawSegments.length - 1];
  const durationSeconds = Math.floor(
    (lastSegment.offset + lastSegment.duration) / 1000
  );

  // Duration check
  if (durationSeconds > MAX_VIDEO_DURATION_SECONDS) {
    throw new TranscriptError(
      `This video is ${formatDuration(durationSeconds)} long, which exceeds the ${formatDuration(MAX_VIDEO_DURATION_SECONDS)} maximum. Please use a shorter video.`,
      "VIDEO_TOO_LONG"
    );
  }

  // Concatenate transcript text
  const fullText = rawSegments
    .map((seg) => seg.text.trim())
    .filter((text) => text.length > 0)
    .join(" ")
    .replace(/\s+/g, " ") // normalize whitespace
    .trim();

  // Minimum content check
  if (fullText.length < MIN_TRANSCRIPT_LENGTH) {
    throw new TranscriptError(
      `The transcript is too short (${fullText.length} characters). Please use a longer educational video with more spoken content.`,
      "TRANSCRIPT_TOO_SHORT"
    );
  }

  const segments: TranscriptSegment[] = rawSegments.map((seg) => ({
    text: seg.text,
    offset: seg.offset,
    duration: seg.duration,
  }));

  return {
    video_id: videoId,
    title: `YouTube Video (${videoId})`, // Title fetched via oEmbed if needed
    full_text: fullText,
    segments,
    duration_seconds: durationSeconds,
  };
}

/**
 * Fetch the YouTube video title via oEmbed API (no API key required).
 * Falls back to a generic title on failure.
 */
export async function fetchVideoTitle(videoId: string): Promise<string> {
  try {
    const url = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (response.ok) {
      const data = await response.json();
      return data.title ?? `YouTube Video ${videoId}`;
    }
  } catch {
    // Silently fall through — title is cosmetic
  }
  return `YouTube Video ${videoId}`;
}
