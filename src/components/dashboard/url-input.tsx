/**
 * ytnovel — Dashboard URL Input Component
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/badge";
import { isValidYouTubeUrl, extractYouTubeVideoId, getYouTubeThumbnail } from "@/lib/utils";
import { CREDITS_PER_JOB } from "@/lib/config";
import Image from "next/image";

interface UrlInputProps {
  userCredits: number;
  onProjectCreated: (projectId: string) => void;
}

export function UrlInput({ userCredits, onProjectCreated }: UrlInputProps) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleUrlChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    setUrl(value);
    setError(null);

    if (value.trim() === "") {
      setIsValid(null);
      setVideoId(null);
      return;
    }

    const valid = isValidYouTubeUrl(value);
    setIsValid(valid);
    setVideoId(valid ? extractYouTubeVideoId(value) : null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid || !url.trim()) return;
    if (userCredits < CREDITS_PER_JOB) {
      setError(
        `You need ${CREDITS_PER_JOB} credit to generate a book. Purchase more credits below.`
      );
      return;
    }
    setShowModal(true);
  }

  async function handleConfirm() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ youtube_url: url.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Failed to start generation");
      }

      setShowModal(false);
      setUrl("");
      setIsValid(null);
      setVideoId(null);
      onProjectCreated(data.project_id);
      router.push(`/dashboard/projects/${data.project_id}`);
    } catch (err) {
      setError(String(err instanceof Error ? err.message : err));
    } finally {
      setLoading(false);
    }
  }

  const hasEnoughCredits = userCredits >= CREDITS_PER_JOB;

  return (
    <>
      <div className="glass-card p-6 md:p-8">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">Generate a book</h2>
          <p className="text-sm text-slate-400 mt-1">
            Paste a YouTube URL and we&apos;ll turn it into a KDP-ready manuscript.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            {/* YouTube icon */}
            <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg className="h-4 w-4 text-red-400" viewBox="0 0 24 24" fill="currentColor">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
            </div>
            <input
              id="youtube-url-input"
              type="url"
              value={url}
              onChange={handleUrlChange}
              placeholder="https://youtube.com/watch?v=..."
              className="input-field pl-10 pr-10"
              aria-label="YouTube URL"
              aria-invalid={isValid === false}
            />
            {/* Validation indicator */}
            {isValid !== null && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2">
                {isValid ? (
                  <svg className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </div>
            )}
          </div>

          {/* Validation message */}
          {isValid === false && (
            <p className="text-xs text-rose-400">
              That doesn&apos;t look like a valid YouTube URL. Try copying the URL from your browser.
            </p>
          )}

          {/* Error message */}
          {error && (
            <div
              className="rounded-xl px-4 py-3 text-sm text-rose-300"
              style={{
                background: "rgba(244, 63, 94, 0.08)",
                border: "1px solid rgba(244, 63, 94, 0.2)",
              }}
            >
              {error}
            </div>
          )}

          {/* Credit warning */}
          {!hasEnoughCredits && (
            <div
              className="rounded-xl px-4 py-3 text-sm text-amber-300"
              style={{
                background: "rgba(251, 191, 36, 0.08)",
                border: "1px solid rgba(251, 191, 36, 0.2)",
              }}
            >
              You have {userCredits} credit{userCredits !== 1 ? "s" : ""}. You need at least{" "}
              {CREDITS_PER_JOB} to generate a book.{" "}
              <a href="#pricing" className="underline text-amber-200">
                Purchase credits
              </a>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              ⚡ Uses {CREDITS_PER_JOB} credit · ~6–15 min to generate
            </span>
            <Button
              type="submit"
              variant="primary"
              disabled={!isValid || !url.trim() || !hasEnoughCredits}
              id="generate-book-btn"
            >
              Generate book
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Button>
          </div>
        </form>
      </div>

      {/* Confirmation Modal */}
      <Modal
        open={showModal}
        onClose={() => !loading && setShowModal(false)}
        title="Confirm book generation"
      >
        <div className="space-y-4">
          {/* Video thumbnail preview */}
          {videoId && (
            <div className="rounded-xl overflow-hidden">
              <Image
                src={getYouTubeThumbnail(videoId)}
                alt="YouTube video thumbnail"
                width={480}
                height={270}
                className="w-full h-auto object-cover"
              />
            </div>
          )}

          <p className="text-sm text-slate-300">
            This will use <strong className="text-purple-300">{CREDITS_PER_JOB} credit</strong> and
            start a ~6–15 minute AI pipeline to generate your KDP-ready book. You&apos;ll be
            redirected to the status page automatically.
          </p>

          <div
            className="rounded-xl px-4 py-3 text-xs text-slate-400"
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <strong className="text-slate-300">URL:</strong>{" "}
            <span className="break-all">{url}</span>
          </div>

          <p className="text-xs text-slate-500">
            Your credit is refunded automatically if generation fails.
          </p>

          <div className="flex gap-3 pt-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setShowModal(false)}
              disabled={loading}
              id="modal-cancel-btn"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              className="flex-1"
              onClick={handleConfirm}
              loading={loading}
              id="modal-confirm-btn"
            >
              Start generation
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
