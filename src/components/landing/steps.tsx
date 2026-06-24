/**
 * ytnovel — 6-Step Process Visualizer
 */

const STEPS = [
  {
    number: "01",
    title: "Paste YouTube URL",
    description: "Drop any long-form educational YouTube video URL into the dashboard.",
    icon: "🔗",
    color: "#7c3aed",
  },
  {
    number: "02",
    title: "Transcript Extraction",
    description: "We pull the full captions, validate the content, and prepare the raw text for the AI pipeline.",
    icon: "📝",
    color: "#8b5cf6",
  },
  {
    number: "03",
    title: "AI Chapter Outlining",
    description: "Gemini 2.5 Flash maps the content into a logical, market-ready chapter structure with titles and key points.",
    icon: "🗂️",
    color: "#9333ea",
  },
  {
    number: "04",
    title: "Multi-Agent Drafting",
    description: "Gemini 2.5 Pro expands each chapter into 2,000+ words of detailed prose. gpt-4o-mini serves as backup.",
    icon: "✍️",
    color: "#a855f7",
  },
  {
    number: "05",
    title: "Anti-AI Humanization",
    description: "Two-pass humanizer scrubs 30+ AI markers and rewrites the text to pass AI-detection tools naturally.",
    icon: "🔬",
    color: "#c026d3",
  },
  {
    number: "06",
    title: "KDP PDF Generation",
    description: "Your manuscript is formatted into a 6\" × 9\" trade paperback PDF with proper margins, chapter breaks, and headers — ready to upload to Amazon KDP.",
    icon: "📚",
    color: "#7c3aed",
  },
];

export function Steps() {
  return (
    <section
      id="how-it-works"
      className="py-24 relative"
      aria-labelledby="steps-heading"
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
            The 6-step pipeline
          </div>
          <h2
            id="steps-heading"
            className="text-4xl font-bold text-white mb-4"
          >
            From URL to manuscript
            <br />
            <span className="text-gradient">in under 15 minutes.</span>
          </h2>
        </div>

        {/* Step grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {STEPS.map((step, i) => (
            <div
              key={i}
              className="glass-card p-6 relative group"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              {/* Step number */}
              <div
                className="absolute top-4 right-4 text-xs font-mono font-bold"
                style={{ color: "rgba(124,58,237,0.4)" }}
              >
                {step.number}
              </div>

              {/* Icon */}
              <div
                className="h-12 w-12 rounded-xl flex items-center justify-center text-2xl mb-4 transition-transform duration-300 group-hover:scale-110"
                style={{
                  background: `${step.color}18`,
                  border: `1px solid ${step.color}30`,
                }}
              >
                {step.icon}
              </div>

              <h3 className="text-base font-semibold text-white mb-2">{step.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{step.description}</p>

              {/* Connecting arrow (not on last item in each row) */}
              {i < STEPS.length - 1 && (
                <div
                  className="hidden lg:block absolute top-1/2 -right-3 -translate-y-1/2 w-6 h-6 z-10"
                  aria-hidden="true"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="rgba(124, 58, 237, 0.4)"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
