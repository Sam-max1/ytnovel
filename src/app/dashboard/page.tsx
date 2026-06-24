/**
 * ytnovel — Main Dashboard Page
 */

import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/navigation/navbar";
import { UrlInput } from "@/components/dashboard/url-input";
import { ProjectCard, EmptyState } from "@/components/dashboard/project-card";
import { supabaseAdmin, upsertUser, getUserCredits } from "@/lib/supabase";
import type { Project } from "@/types";

export const metadata: Metadata = {
  title: "Dashboard | ytnovel",
  description: "Generate KDP-ready books from your YouTube videos.",
  robots: { index: false },
};

// Revalidate every 10 seconds so completed projects appear
export const revalidate = 10;

export default async function DashboardPage() {
  const { userId, sessionClaims } = await auth();
  if (!userId) redirect("/sign-in");

  // Ensure user exists in DB
  const email =
    (sessionClaims?.email as string | undefined) ?? `${userId}@ytnovel.user`;
  await upsertUser(userId, email);

  // Fetch user credits and projects in parallel
  const [credits, { data: projectsData }] = await Promise.all([
    getUserCredits(userId),
    supabaseAdmin
      .from("projects")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const projects = (projectsData ?? []) as Project[];
  const userCredits = credits ?? 0;

  const activeProjects = projects.filter(
    (p) => p.status === "processing" || p.status === "pending"
  );
  const completedProjects = projects.filter(
    (p) => p.status === "completed" || p.status === "failed"
  );

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">

          {/* Dashboard Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-white">Dashboard</h1>
              <p className="text-slate-400 text-sm mt-1">
                Manage your book generation pipeline
              </p>
            </div>
            {/* Credits badge */}
            <div
              className="flex items-center gap-2 rounded-xl px-4 py-2"
              style={{
                background: "rgba(124,58,237,0.10)",
                border: "1px solid rgba(124,58,237,0.25)",
              }}
            >
              <span className="text-purple-400 text-lg">⚡</span>
              <div>
                <div className="text-white font-bold text-lg leading-none">{userCredits}</div>
                <div className="text-purple-300 text-xs">
                  credit{userCredits !== 1 ? "s" : ""}
                </div>
              </div>
            </div>
          </div>

          {/* URL Input */}
          <div className="mb-10">
            <UrlInput
              userCredits={userCredits}
              onProjectCreated={() => {}}
            />
          </div>

          {/* Active Projects */}
          {activeProjects.length > 0 && (
            <section className="mb-8" aria-labelledby="active-projects-heading">
              <h2
                id="active-projects-heading"
                className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4"
              >
                In Progress ({activeProjects.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </section>
          )}

          {/* Past Projects */}
          <section aria-labelledby="past-projects-heading">
            <h2
              id="past-projects-heading"
              className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4"
            >
              {completedProjects.length > 0
                ? `Past Generations (${completedProjects.length})`
                : "Your Books"}
            </h2>
            {projects.length === 0 ? (
              <EmptyState />
            ) : completedProjects.length === 0 ? (
              <p className="text-slate-500 text-sm">
                Completed books will appear here.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {completedProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            )}
          </section>

          {/* Buy credits link */}
          {userCredits < 3 && (
            <div
              className="mt-10 glass-card p-5 flex items-center justify-between gap-4"
              style={{ borderColor: "rgba(124,58,237,0.25)" }}
            >
              <div>
                <p className="text-sm font-medium text-white">
                  Running low on credits
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  You have {userCredits} credit{userCredits !== 1 ? "s" : ""} remaining.
                  Each book costs {1} credit.
                </p>
              </div>
              <a
                href="/#pricing"
                className="btn-primary text-sm px-5 py-2.5 flex-shrink-0"
                id="buy-credits-btn"
              >
                Buy credits
              </a>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
