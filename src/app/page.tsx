/**
 * ytnovel — Landing Page
 */

import type { Metadata } from "next";
import { Navbar } from "@/components/navigation/navbar";
import { Hero } from "@/components/landing/hero";
import { Features } from "@/components/landing/features";
import { Steps } from "@/components/landing/steps";
import { Pricing } from "@/components/landing/pricing";
import Link from "next/link";

export const metadata: Metadata = {
  title: "ytnovel — Turn YouTube Videos Into KDP-Ready Books",
  description:
    "ytnovel converts long-form educational YouTube videos into fully formatted, KDP-ready books using a multi-agent AI pipeline with Anti-AI humanization. Generate your first book free.",
};

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Features />
        <Steps />
        <Pricing />

        {/* Final CTA section */}
        <section className="py-24 text-center" aria-labelledby="cta-heading">
          <div className="mx-auto max-w-3xl px-4">
            <div
              className="glass-card p-10 md:p-14 relative overflow-hidden"
              style={{ borderColor: "rgba(124,58,237,0.4)" }}
            >
              {/* Background glow */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "radial-gradient(ellipse at center, rgba(124,58,237,0.12) 0%, transparent 70%)",
                }}
              />
              <div className="relative">
                <h2
                  id="cta-heading"
                  className="text-3xl md:text-4xl font-bold text-white mb-4"
                >
                  Your video catalog is a
                  <br />
                  <span className="text-gradient">publishing goldmine.</span>
                </h2>
                <p className="text-slate-400 mb-8 max-w-xl mx-auto">
                  Every hour of educational content you&apos;ve filmed is a book waiting to be written.
                  Start with one video and see what ytnovel produces.
                </p>
                <Link
                  href="/dashboard"
                  className="btn-primary text-base px-8 py-4 inline-flex items-center gap-2"
                  id="final-cta-btn"
                >
                  Generate your first book — free
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/5 py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <Link href="/" className="flex items-center gap-2">
                <div
                  className="h-7 w-7 rounded-lg flex items-center justify-center text-white font-bold text-xs"
                  style={{
                    background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
                  }}
                >
                  Y
                </div>
                <span className="text-white font-semibold">ytnovel</span>
              </Link>
              <p className="text-xs text-slate-500">
                © {new Date().getFullYear()} ytnovel. Built for creators.
              </p>
              <div className="flex gap-6">
                <Link href="/sign-in" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                  Sign in
                </Link>
                <a href="#pricing" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                  Pricing
                </a>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}
