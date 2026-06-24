/**
 * ytnovel — Project Card, Project Status Tracker, and Empty State
 */

"use client";

import Link from "next/link";
import { StatusBadge, Progress } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRelativeTime, truncate } from "@/lib/utils";
import type { Project } from "@/types";

// ── Project Card ──────────────────────────────────────────────────────────────

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const isProcessing = project.status === "processing" || project.status === "pending";
  const isCompleted = project.status === "completed";
  const isFailed = project.status === "failed";

  return (
    <div className="glass-card p-5 flex flex-col gap-4 group hover:border-purple-700/40 transition-all duration-300">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-white truncate">
            {project.title ?? "Generating book..."}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 truncate">
            {truncate(project.source_url, 50)}
          </p>
        </div>
        <StatusBadge status={project.status} className="flex-shrink-0" />
      </div>

      {/* Progress (for processing) */}
      {isProcessing && (
        <div className="space-y-1.5">
          <Progress value={project.progress_pct} animated />
          <p className="text-xs text-slate-400 italic">
            {project.status_message ?? "Processing..."}
          </p>
        </div>
      )}

      {/* Stats (for completed) */}
      {isCompleted && (
        <div className="flex items-center gap-4 text-xs">
          {project.chapter_count && (
            <span className="text-slate-400">
              <span className="text-white font-medium">{project.chapter_count}</span> chapters
            </span>
          )}
          {project.word_count && (
            <span className="text-slate-400">
              <span className="text-white font-medium">
                {(project.word_count / 1000).toFixed(1)}k
              </span>{" "}
              words
            </span>
          )}
        </div>
      )}

      {/* Error (for failed) */}
      {isFailed && project.error_message && (
        <p className="text-xs text-rose-400 line-clamp-2">{project.error_message}</p>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-1 border-t border-white/5">
        <span className="text-xs text-slate-500">
          {formatRelativeTime(project.created_at)}
        </span>
        <div className="flex gap-2">
          {isCompleted && (
            <a
              href={`/api/projects/${project.id}/download`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-purple-400 hover:text-purple-300 transition-colors"
              id={`download-${project.id}`}
            >
              Download PDF →
            </a>
          )}
          {isProcessing && (
            <Link
              href={`/dashboard/projects/${project.id}`}
              className="text-xs font-medium text-slate-400 hover:text-white transition-colors"
              id={`view-project-${project.id}`}
            >
              View status →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Project Status Tracker ──────────────────────────────────────────────────

interface ProjectStatusProps {
  project: Project;
}

export function ProjectStatusTracker({ project }: ProjectStatusProps) {
  const isCompleted = project.status === "completed";
  const isFailed = project.status === "failed";

  return (
    <div className="glass-card p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">
            {project.title ?? "Generating your book..."}
          </h2>
          <p className="text-sm text-slate-400 mt-1 break-all">
            {project.source_url}
          </p>
        </div>
        <StatusBadge status={project.status} />
      </div>

      {/* Main progress bar */}
      <div className="space-y-2">
        <Progress value={project.progress_pct} showLabel animated={!isCompleted && !isFailed} />
        <p
          className="text-sm font-medium transition-all duration-500"
          style={{ color: isFailed ? "#fb7185" : isCompleted ? "#34d399" : "#c4b5fd" }}
        >
          {project.status_message ?? "Starting..."}
        </p>
      </div>

      {/* Completed state */}
      {isCompleted && (
        <div
          className="rounded-xl p-4 space-y-4"
          style={{
            background: "rgba(16, 185, 129, 0.06)",
            border: "1px solid rgba(16, 185, 129, 0.2)",
          }}
        >
          <div className="flex items-center gap-2 text-emerald-400">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-semibold">Book generation complete!</span>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            {project.chapter_count && (
              <span className="text-slate-300">
                <strong className="text-white">{project.chapter_count}</strong> chapters
              </span>
            )}
            {project.word_count && (
              <span className="text-slate-300">
                <strong className="text-white">{project.word_count.toLocaleString()}</strong> words
              </span>
            )}
          </div>
          <a
            href={`/api/projects/${project.id}/download`}
            target="_blank"
            rel="noopener noreferrer"
            id="download-manuscript-btn"
          >
            <Button variant="primary" className="w-full sm:w-auto">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download KDP-Ready PDF
            </Button>
          </a>
        </div>
      )}

      {/* Failed state */}
      {isFailed && (
        <div
          className="rounded-xl p-4 space-y-3"
          style={{
            background: "rgba(244, 63, 94, 0.06)",
            border: "1px solid rgba(244, 63, 94, 0.2)",
          }}
        >
          <div className="flex items-center gap-2 text-rose-400">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-semibold">Generation failed</span>
          </div>
          <p className="text-sm text-rose-300">
            {project.error_message ?? project.status_message ?? "An unexpected error occurred."}
          </p>
          <p className="text-xs text-slate-500">
            Your credit has been refunded automatically.
          </p>
          <Link href="/dashboard">
            <Button variant="secondary" className="w-full sm:w-auto" id="try-again-btn">
              Try another video
            </Button>
          </Link>
        </div>
      )}

      {/* Processing steps visualization */}
      {!isCompleted && !isFailed && (
        <div className="space-y-2">
          {[
            { label: "Fetching transcript", pct: 10 },
            { label: "Structuring chapters", pct: 25 },
            { label: "Drafting manuscript", pct: 70 },
            { label: "Humanizing content", pct: 88 },
            { label: "Generating PDF", pct: 98 },
          ].map((step) => {
            const done = project.progress_pct >= step.pct;
            const active =
              project.progress_pct >= step.pct - 15 && project.progress_pct < step.pct;
            return (
              <div key={step.label} className="flex items-center gap-3">
                <div
                  className="h-4 w-4 rounded-full flex-shrink-0 transition-all duration-500"
                  style={{
                    background: done
                      ? "#34d399"
                      : active
                      ? "#7c3aed"
                      : "rgba(255,255,255,0.1)",
                    boxShadow: active ? "0 0 8px rgba(124,58,237,0.6)" : "none",
                  }}
                >
                  {active && (
                    <div className="h-full w-full rounded-full bg-purple-400 animate-ping opacity-75" />
                  )}
                </div>
                <span
                  className="text-sm transition-colors duration-300"
                  style={{
                    color: done ? "#34d399" : active ? "#c4b5fd" : "#475569",
                  }}
                >
                  {step.label}
                  {active && <span className="typing-dots" />}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Empty State ──────────────────────────────────────────────────────────────

export function EmptyState() {
  return (
    <div className="text-center py-16 space-y-6">
      <div className="mx-auto h-20 w-20 rounded-2xl flex items-center justify-center text-4xl animate-float"
        style={{ background: "rgba(124,58,237,0.12)", border: "1px solid rgba(124,58,237,0.2)" }}
      >
        📚
      </div>
      <div>
        <h3 className="text-lg font-semibold text-white mb-2">
          No books generated yet
        </h3>
        <p className="text-slate-400 text-sm max-w-sm mx-auto">
          Paste a YouTube URL above and generate your first KDP-ready manuscript.
          It takes 6–15 minutes.
        </p>
      </div>
      <div
        className="glass-card p-4 max-w-sm mx-auto text-left"
        style={{ borderColor: "rgba(124,58,237,0.2)" }}
      >
        <p className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wide">
          Example input
        </p>
        <code className="text-xs text-purple-300 break-all">
          https://youtube.com/watch?v=dQw4w9WgXcQ
        </code>
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
          <span className="text-emerald-400">→</span>
          <span>8 chapters · 21,000 words · KDP-ready PDF</span>
        </div>
      </div>
    </div>
  );
}
