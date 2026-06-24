/**
 * ytnovel — Navigation Bar
 */

"use client";

import Link from "next/link";
import { UserButton, useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";

export function Navbar() {
  const { user, isLoaded } = useUser();
  const [credits, setCredits] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(false);

  // Fetch credits when user is loaded
  useEffect(() => {
    if (!user) return;
    fetch("/api/projects")
      .then((r) => r.ok ? r.json() : null)
      .catch(() => null);
    // Credits are fetched separately from the user profile
    fetch("/api/health")
      .catch(() => null);
  }, [user]);

  // Scroll shadow effect
  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <header
      className="fixed top-0 left-0 right-0 z-40 transition-all duration-300"
      style={{
        background: scrolled
          ? "rgba(10, 10, 20, 0.95)"
          : "transparent",
        backdropFilter: scrolled ? "blur(12px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(255,255,255,0.06)" : "1px solid transparent",
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group" id="navbar-logo">
            <div
              className="h-8 w-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
              style={{
                background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
                boxShadow: "0 0 12px rgba(124, 58, 237, 0.4)",
              }}
            >
              Y
            </div>
            <span className="text-white font-semibold text-lg tracking-tight group-hover:text-purple-300 transition-colors">
              ytnovel
            </span>
          </Link>

          {/* Center Nav (landing page only) */}
          {!user && (
            <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
              <a href="#features" className="nav-link" id="nav-features">Features</a>
              <a href="#how-it-works" className="nav-link" id="nav-how-it-works">How it works</a>
              <a href="#pricing" className="nav-link" id="nav-pricing">Pricing</a>
            </nav>
          )}

          {/* Right side */}
          <div className="flex items-center gap-4">
            {isLoaded && user ? (
              <>
                {/* Credit balance */}
                {credits !== null && (
                  <Link
                    href="#pricing"
                    className="hidden sm:flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
                    style={{
                      background: "rgba(124, 58, 237, 0.12)",
                      border: "1px solid rgba(124, 58, 237, 0.25)",
                      color: "#c4b5fd",
                    }}
                    id="navbar-credits"
                  >
                    <span>⚡</span>
                    <span>{credits} credit{credits !== 1 ? "s" : ""}</span>
                  </Link>
                )}
                {/* Dashboard link */}
                <Link
                  href="/dashboard"
                  className="hidden sm:inline-flex text-sm font-medium text-slate-300 hover:text-white transition-colors"
                  id="navbar-dashboard-link"
                >
                  Dashboard
                </Link>
                {/* Clerk user button */}
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      avatarBox: "h-8 w-8",
                    },
                  }}
                />
              </>
            ) : isLoaded ? (
              <Link
                href="/sign-in"
                className="btn-primary text-sm px-5 py-2.5"
                id="navbar-sign-in"
              >
                Sign in
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
