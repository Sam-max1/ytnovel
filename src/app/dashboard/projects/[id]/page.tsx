/**
 * ytnovel — Project Status Page
 * Real-time polling of the Trigger.dev pipeline progress.
 */

"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/navigation/navbar";
import { ProjectStatusTracker } from "@/components/dashboard/project-card";
import { POLL_INTERVAL_MS } from "@/lib/config";
import type { Project } from "@/types";

export default function ProjectStatusPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProject = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        cache: "no-store",
      });
      if (res.status === 404) {
        setError("Project not found.");
        return;
      }
      if (!res.ok) {
        setError("Failed to load project status.");
        return;
      }
      const data = await res.json();
      setProject(data.project);
    } catch {
      setError("Network error. Retrying...");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  // Initial fetch
  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  // Polling — stops when completed or failed
  useEffect(() => {
    const isDone =
      project?.status === "completed" || project?.status === "failed";
    if (isDone) return;

    const interval = setInterval(fetchProject, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [project?.status, fetchProject]);

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
          {/* Breadcrumb */}
          <nav className="mb-6" aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-slate-500">
              <li>
                <Link href="/dashboard" className="hover:text-slate-300 transition-colors">
                  Dashboard
                </Link>
              </li>
              <li aria-hidden="true">›</li>
              <li className="text-slate-300">Project status</li>
            </ol>
          </nav>

          {/* Loading skeleton */}
          {loading && (
            <div className="glass-card p-6 md:p-8 space-y-4 animate-pulse">
              <div className="h-6 bg-white/5 rounded-lg w-3/4" />
              <div className="h-4 bg-white/5 rounded w-full" />
              <div className="h-2 bg-white/5 rounded-full w-full" />
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-4 w-4 rounded-full bg-white/5" />
                    <div className="h-3 bg-white/5 rounded w-40" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div
              className="glass-card p-6 text-center space-y-4"
              role="alert"
            >
              <div className="text-4xl">❌</div>
              <p className="text-slate-300">{error}</p>
              <Link href="/dashboard">
                <span className="btn-secondary inline-flex">← Back to dashboard</span>
              </Link>
            </div>
          )}

          {/* Project Status Tracker */}
          {!loading && !error && project && (
            <ProjectStatusTracker project={project} />
          )}

          {/* Back link */}
          {!loading && project && (
            <div className="mt-6 text-center">
              <Link
                href="/dashboard"
                className="text-sm text-slate-500 hover:text-slate-300 transition-colors"
                id="back-to-dashboard-link"
              >
                ← Back to all projects
              </Link>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
