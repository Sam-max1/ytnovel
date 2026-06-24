/**
 * ytnovel — Badge + Progress + Modal Components
 */

"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type { ProjectStatus } from "@/types";

// ── Badge ────────────────────────────────────────────────────────────────────

interface BadgeProps {
  status: ProjectStatus;
  className?: string;
}

const STATUS_CONFIG: Record<
  ProjectStatus,
  { label: string; className: string; dot: string }
> = {
  pending: {
    label: "Queued",
    className: "bg-slate-800 text-slate-300 border border-slate-700",
    dot: "bg-slate-400",
  },
  processing: {
    label: "Processing",
    className: "bg-purple-900/50 text-purple-300 border border-purple-700/40",
    dot: "bg-purple-400 animate-pulse",
  },
  completed: {
    label: "Complete",
    className: "bg-emerald-900/40 text-emerald-300 border border-emerald-700/40",
    dot: "bg-emerald-400",
  },
  failed: {
    label: "Failed",
    className: "bg-rose-900/40 text-rose-300 border border-rose-700/40",
    dot: "bg-rose-400",
  },
};

export function StatusBadge({ status, className }: BadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <span className={cn("badge", config.className, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dot)} />
      {config.label}
    </span>
  );
}

// ── Progress Bar ─────────────────────────────────────────────────────────────

interface ProgressProps {
  value: number; // 0–100
  className?: string;
  showLabel?: boolean;
  animated?: boolean;
}

export function Progress({ value, className, showLabel = false, animated = true }: ProgressProps) {
  const pct = Math.min(100, Math.max(0, value));

  return (
    <div className={cn("space-y-1", className)}>
      {showLabel && (
        <div className="flex justify-between text-xs text-slate-400">
          <span>Progress</span>
          <span className="font-medium text-purple-400">{Math.round(pct)}%</span>
        </div>
      )}
      <div className="h-2 w-full rounded-full bg-navy-700 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out relative"
          style={{
            width: `${pct}%`,
            background: "linear-gradient(90deg, #6d28d9 0%, #7c3aed 50%, #a78bfa 100%)",
          }}
        >
          {animated && pct < 100 && (
            <div className="absolute inset-0 progress-shimmer rounded-full" />
          )}
        </div>
      </div>
    </div>
  );
}

// ── Modal ────────────────────────────────────────────────────────────────────

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, children, className }: ModalProps) {
  React.useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) {
      document.addEventListener("keydown", handleKey);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Modal Panel */}
      <div
        className={cn(
          "glass-card relative z-10 w-full max-w-md p-6 animate-fade-slide-up",
          className
        )}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 id="modal-title" className="text-lg font-semibold text-white">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/5"
            aria-label="Close modal"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
