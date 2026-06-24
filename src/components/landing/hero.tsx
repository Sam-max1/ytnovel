/**
 * ytnovel — Landing Page Hero Section
 */

import Link from "next/link";

export function Hero() {
  return (
    <section
      className="relative min-h-screen flex items-center justify-center pt-16 pb-24 overflow-hidden"
      aria-labelledby="hero-heading"
    >
      {/* Decorative background grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: `
            linear-gradient(rgba(124, 58, 237, 0.15) 1px, transparent 1px),
            linear-gradient(90deg, rgba(124, 58, 237, 0.15) 1px, transparent 1px)
          `,
          backgroundSize: "60px 60px",
        }}
      />

      {/* Purple glow center */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(124,58,237,0.12) 0%, transparent 70%)",
          filter: "blur(60px)",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 text-center">
        {/* Pill badge */}
        <div
          className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold mb-8 animate-fade-slide-up"
          style={{
            background: "rgba(124, 58, 237, 0.12)",
            border: "1px solid rgba(124, 58, 237, 0.3)",
            color: "#c4b5fd",
          }}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-purple-400 animate-pulse" />
          Multi-agent AI publishing pipeline
        </div>

        {/* Main headline */}
        <h1
          id="hero-heading"
          className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight mb-6 animate-fade-slide-up delay-100"
          style={{ lineHeight: "1.05" }}
        >
          <span className="text-white">Turn YouTube videos</span>
          <br />
          <span className="text-gradient">into royalty-earning books.</span>
        </h1>

        {/* Subtitle */}
        <p className="mx-auto max-w-2xl text-lg sm:text-xl text-slate-400 mb-10 leading-relaxed animate-fade-slide-up delay-200">
          Paste a YouTube URL. Our multi-agent AI pipeline transcribes, outlines, drafts,
          and humanizes your content into a{" "}
          <span className="text-slate-200 font-medium">KDP-ready manuscript</span> — in under
          15 minutes. No ghostwriter needed.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-slide-up delay-300">
          <Link
            href="/dashboard"
            className="btn-primary text-base px-8 py-4 animate-pulse-purple"
            id="hero-cta-primary"
          >
            Generate your first book
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
          <a
            href="#how-it-works"
            className="btn-secondary text-base px-8 py-4"
            id="hero-cta-secondary"
          >
            See how it works
          </a>
        </div>

        {/* Social proof stats */}
        <div className="mt-16 flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-12 animate-fade-slide-up delay-400">
          {[
            { value: "~12 min", label: "Average generation time" },
            { value: "20K+", label: "Words per book" },
            { value: "30+", label: "Anti-AI patterns applied" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-2xl font-bold text-white">{stat.value}</div>
              <div className="text-sm text-slate-500 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Visual bridge — video to book */}
        <div className="mt-20 relative mx-auto max-w-4xl animate-fade-slide-up delay-500">
          <div className="glass-card p-6 md:p-8">
            <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
              {/* YouTube side */}
              <div
                className="flex-1 rounded-xl p-4 flex items-center gap-3"
                style={{
                  background: "rgba(255,0,0,0.06)",
                  border: "1px solid rgba(255,0,0,0.15)",
                }}
              >
                <div
                  className="h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: "rgba(255,0,0,0.15)" }}
                >
                  <svg className="h-6 w-6 text-red-400" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </div>
                <div className="text-left min-w-0">
                  <div className="text-xs text-slate-400 mb-1">Input</div>
                  <div className="text-sm font-medium text-white truncate">
                    youtube.com/watch?v=...
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">Long-form educational video</div>
                </div>
              </div>

              {/* Arrow + pipeline */}
              <div className="flex flex-col items-center gap-1 flex-shrink-0">
                <div className="text-xs text-purple-400 font-medium">AI Pipeline</div>
                <div className="flex items-center gap-1">
                  {["📝", "🧠", "✍️", "🔬", "📄"].map((icon, i) => (
                    <div
                      key={i}
                      className="h-7 w-7 rounded-lg flex items-center justify-center text-sm"
                      style={{
                        background: "rgba(124, 58, 237, 0.12)",
                        border: "1px solid rgba(124, 58, 237, 0.2)",
                        animationDelay: `${i * 0.15}s`,
                      }}
                    >
                      {icon}
                    </div>
                  ))}
                </div>
                <div className="text-xs text-slate-500">6–15 min</div>
              </div>

              {/* Book side */}
              <div
                className="flex-1 rounded-xl p-4 flex items-center gap-3"
                style={{
                  background: "rgba(124, 58, 237, 0.06)",
                  border: "1px solid rgba(124, 58, 237, 0.2)",
                }}
              >
                <div
                  className="h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0 text-2xl"
                  style={{ background: "rgba(124, 58, 237, 0.15)" }}
                >
                  📚
                </div>
                <div className="text-left min-w-0">
                  <div className="text-xs text-slate-400 mb-1">Output</div>
                  <div className="text-sm font-medium text-white">KDP-Ready Manuscript</div>
                  <div className="text-xs text-purple-400 mt-0.5">PDF · 20K+ words · 8 chapters</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
