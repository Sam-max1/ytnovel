/**
 * ytnovel — Feature Grid Section
 */

const FEATURES = [
  {
    icon: "🎬",
    title: "YouTube URL Ingestion",
    description:
      "Paste any long-form YouTube link. We validate, extract the transcript, and handle every edge case — private videos, missing captions, and over-length content.",
    span: "col-span-1",
  },
  {
    icon: "⚡",
    title: "Asynchronous AI Pipeline",
    description:
      "Built on Trigger.dev to guarantee job completion beyond serverless timeout limits. Your 15-minute pipeline runs safely in the background — no dropped connections.",
    span: "col-span-1 md:col-span-1",
  },
  {
    icon: "🔬",
    title: "Anti-AI Humanizer Engine",
    description:
      "30+ pattern rules eliminate AI-detection markers: em dashes, copula phrases, promotional vocabulary, rule-of-three forcing, and transitional filler. Two-pass system.",
    span: "col-span-1 md:col-span-2",
    highlight: true,
  },
  {
    icon: "📚",
    title: "KDP-Ready PDF Output",
    description:
      "6\" × 9\" trade paperback formatting with proper margins, serif body text, chapter page breaks, running headers, and a table of contents — ready to upload directly to KDP.",
    span: "col-span-1 md:col-span-2",
  },
  {
    icon: "📊",
    title: "Real-Time Status Dashboard",
    description:
      "Watch your book come to life. Granular progress updates every step of the way — from transcript fetching to PDF upload.",
    span: "col-span-1",
  },
  {
    icon: "⚡",
    title: "Credit-Based Access",
    description:
      "One credit per book generated. No subscriptions, no monthly commitments. Buy credits when you need them — Studio, Agency, or Pro tiers available.",
    span: "col-span-1",
  },
];

export function Features() {
  return (
    <section
      id="features"
      className="relative py-24 overflow-hidden"
      aria-labelledby="features-heading"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <div
            className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold mb-4"
            style={{
              background: "rgba(124, 58, 237, 0.10)",
              border: "1px solid rgba(124, 58, 237, 0.25)",
              color: "#c4b5fd",
            }}
          >
            What makes ytnovel different
          </div>
          <h2
            id="features-heading"
            className="text-4xl font-bold text-white mb-4"
          >
            Built like a publishing studio,
            <br />
            <span className="text-gradient">not a chatbot.</span>
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto">
            Every feature is designed around one goal: producing books you can
            actually publish and sell, not AI slop wrapped in a PDF.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {FEATURES.map((feature, i) => (
            <div
              key={i}
              className={`bento-cell ${feature.span} group`}
              style={
                feature.highlight
                  ? { borderColor: "rgba(124, 58, 237, 0.35)" }
                  : {}
              }
            >
              {feature.highlight && (
                <div
                  className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{
                    background:
                      "radial-gradient(ellipse at 30% 50%, rgba(124,58,237,0.08) 0%, transparent 70%)",
                  }}
                />
              )}
              <div className="relative">
                <div
                  className="h-12 w-12 rounded-xl flex items-center justify-center text-2xl mb-4"
                  style={{
                    background: feature.highlight
                      ? "rgba(124, 58, 237, 0.15)"
                      : "rgba(255, 255, 255, 0.05)",
                    border: `1px solid ${feature.highlight ? "rgba(124, 58, 237, 0.3)" : "rgba(255,255,255,0.08)"}`,
                  }}
                >
                  {feature.icon}
                </div>
                <h3 className="text-base font-semibold text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
