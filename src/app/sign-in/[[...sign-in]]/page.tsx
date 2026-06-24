/**
 * ytnovel — Clerk Sign-In Page (Invite-Only)
 * Sign-up is deliberately disabled. Users are provisioned via Clerk Dashboard.
 */

import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sign In | ytnovel",
  description: "Sign in to your ytnovel account to generate KDP-ready books from YouTube videos.",
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4"
      style={{ background: "var(--bg-primary)" }}
    >
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 mb-8 group">
        <div
          className="h-9 w-9 rounded-xl flex items-center justify-center text-white font-bold"
          style={{
            background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
            boxShadow: "0 0 20px rgba(124, 58, 237, 0.4)",
          }}
        >
          Y
        </div>
        <span className="text-white font-bold text-xl tracking-tight group-hover:text-purple-300 transition-colors">
          ytnovel
        </span>
      </Link>

      {/* Invite-only notice */}
      <div
        className="mb-6 rounded-xl px-4 py-3 text-sm text-center max-w-sm"
        style={{
          background: "rgba(124, 58, 237, 0.08)",
          border: "1px solid rgba(124, 58, 237, 0.2)",
          color: "#c4b5fd",
        }}
      >
        🔒 ytnovel is invite-only. Sign in with your provisioned account.
      </div>

      {/* Clerk SignIn — sign-up link hidden via globals.css overrides and appearance prop */}
      <SignIn
        routing="path"
        path="/sign-in"
        appearance={{
          elements: {
            // Hide the "Don't have an account? Sign up" footer entirely
            footer: { display: "none" },
            footerAction: { display: "none" },
            footerActionLink: { display: "none" },
            // Hide social sign-up
            socialButtonsBlockButton__signUp: { display: "none" },
          },
          layout: {
            showOptionalFields: false,
          },
        }}
      />

      <Link
        href="/"
        className="mt-8 text-xs text-slate-500 hover:text-slate-300 transition-colors"
      >
        ← Back to ytnovel.com
      </Link>
    </div>
  );
}
