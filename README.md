<div align="center">

[![Star this repo](https://img.shields.io/github/stars/Sam-max1/ytnovel?style=for-the-badge&logo=github&label=Star%20ytnovel&color=7c3aed)](https://github.com/Sam-max1/ytnovel)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![Gemini 2.5](https://img.shields.io/badge/Gemini-2.5%20Pro-4285F4?style=for-the-badge&logo=google)](https://deepmind.google/technologies/gemini/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)

<img src="images/banner.png" alt="ytnovel — YouTube to KDP Book" width="100%" />

# ytnovel

### *YouTube URL → KDP-ready book manuscript in minutes.*

**ytnovel** is a multi-agent AI publishing platform that transforms any YouTube video into a professionally formatted, Amazon KDP-ready book manuscript. Paste a URL, and a 5-agent pipeline fetches the transcript, structures chapters, drafts full prose using Gemini 2.5 Pro, strips AI markers with a 30+ rule humanizer engine, and exports a print-ready PDF.

[**View Architecture**](YTNOVEL_ARCHITECTURE_DESIGN.md) · [**Report a Bug**](https://github.com/Sam-max1/ytnovel/issues)

</div>

---

## ✨ What It Does

Content creators, educators, and knowledge entrepreneurs produce hours of valuable video content that most people never find. ytnovel converts that knowledge into a book anyone can hold — formatted to Amazon KDP standards, ready to publish.

**Input:** Any YouTube video URL with captions

**Output (15–30 min pipeline):**
- 📖 Full-length book manuscript (20,000–50,000+ words)
- 📑 Professional table of contents
- 📄 Amazon KDP-ready PDF (6×9 trade paperback format)
- 🤖 Anti-AI-detection humanized prose
- ☁️ Downloadable via signed secure URL

---

## 🚀 Feature List

### Multi-Agent AI Pipeline

| Agent | Model | Responsibility |
|-------|-------|----------------|
| **Transcript Fetcher** | youtube-transcript | Fetches captions, validates URL, handles errors with typed codes |
| **Outliner Agent** | Gemini 2.5 Flash | Analyzes transcript and produces a structured JSON BookOutline with 3–20 chapters |
| **Drafter Agent** | Gemini 2.5 Pro (+ GPT-4o-mini fallback) | Expands each chapter outline into full prose at 2,000 words/chapter target |
| **Humanizer Agent** | Gemini 2.5 Flash + 30+ patterns | Two-pass AI-marker removal to produce natural human-sounding prose |
| **Compiler Agent** | @react-pdf/renderer | Assembles manuscript and generates KDP-formatted PDF |

### Anti-AI Humanizer Engine

A two-pass system to make output undetectable as AI-generated:

**Pass 1 — Deterministic Pattern Scrubbing (30+ rules):**

| Rule Category | Examples |
|---------------|---------|
| Em-dash removal | `—` → `, ` |
| Copula phrase removal | "It is worth noting that", "It should be noted" |
| Promotional vocab scrubbing | "groundbreaking" → "significant", "revolutionary" → "substantial" |
| Transitional filler removal | "Furthermore,", "Moreover,", "Additionally," |
| AI persona markers | "As an AI...", "Certainly!", "Absolutely!" |
| Adverb starters | "Interestingly,", "Notably,", "Importantly," |
| Persuasive tropes | "unlock the power of" → "use", "dive deep into" → "examine" |

**Pass 2 — LLM Natural Voice Rewrite:**
Gemini 2.5 Flash rewrites the Pass 1 output with strict prohibitions matching all 30+ rules, targeting natural conversational prose.

**Audit:**
`auditAIMarkers()` validates cleanliness after both passes. If markers reappear, Pass 1 runs again automatically.

### KDP-Ready PDF Generation

| Feature | Specification |
|---------|--------------|
| Trim size | 6" × 9" standard trade paperback |
| Body font | Georgia 11pt (serif, print-optimized) |
| Line height | 1.7 |
| Margins | 0.75" all sides |
| Running headers | Book title + "ytnovel" branding |
| Page numbers | Center-bottom footer |
| Chapter breaks | Enforced page break per chapter |
| Table of contents | Auto-generated with chapter listing |
| Title page | Full title, subtitle, author, divider |
| Introduction / Conclusion | Separate formatted pages |

### Credit & Billing System

| Tier | Price | Credits | Features |
|------|-------|---------|---------|
| **Free** | $0 | 1 | 1 book, Gemini Flash quality, standard PDF |
| **Studio** | $19 | 10 | Gemini Pro drafting, humanizer engine, KDP PDF |
| **Agency** | $49 | 30 | Priority queue, bulk URL processing |
| **Pro** | $99 | 100 | Gemini Pro + OpenAI hybrid, custom metadata, API access |

### Authentication & Access

| Feature | Description |
|---------|-------------|
| **Invite-only auth** | Clerk authentication with sign-up disabled — invite-only access |
| **JWT sessions** | Secure session management via Clerk |
| **Route protection** | All `/dashboard` and `/api` routes protected via middleware |

### Background Job Orchestration

| Feature | Description |
|---------|-------------|
| **Trigger.dev v3** | 30-minute execution guarantee beyond Vercel's 300s limit |
| **6-stage progress tracking** | Real-time DB progress updates at every pipeline stage |
| **Automatic credit refund** | Credits refunded automatically on any pipeline failure |
| **Per-stage error recovery** | Typed error classes with actionable UI messages for each failure mode |

### Transcript Handling

| Feature | Description |
|---------|-------------|
| **URL validation** | Supports `youtube.com/watch?v=`, `youtu.be/`, and variant formats |
| **Caption extraction** | Fetches auto-generated or manual captions without YouTube API key |
| **Duration limit** | Configurable max video length (default: 2 hours) |
| **Minimum content check** | Rejects videos with too-short transcripts |
| **Typed error codes** | `INVALID_URL`, `NO_CAPTIONS`, `VIDEO_TOO_LONG`, `PRIVATE_VIDEO`, `TRANSCRIPT_TOO_SHORT`, `NETWORK_ERROR` |
| **oEmbed title fetch** | Retrieves video title via YouTube oEmbed API (no API key needed) |

### Storage & Signed Downloads

| Feature | Description |
|---------|-------------|
| **Supabase Storage** | PDF manuscripts stored in `ytnovel-manuscripts` bucket |
| **Signed URLs** | 1-hour signed download URLs generated on request |
| **RLS enforcement** | Row-level security — users only access their own projects |
| **Atomic credit operations** | SQL functions ensure credit deduction is race-condition-safe |

### UI Features

| Feature | Description |
|---------|-------------|
| **Landing page** | Marketing page with hero, feature bento grid, 6-step process, pricing table |
| **Dashboard** | Server component with credit display + project list |
| **Status page** | Real-time 3-second polling with animated progress tracker |
| **Credit modal** | Confirms credit cost before triggering expensive generation |
| **Pricing table** | Integrated Stripe checkout from the landing page |

---

## 🏗️ Architecture

```mermaid
graph TB
    subgraph UI["Next.js 15 App Router (Vercel)"]
        A[Landing Page\n/]
        B[Sign-In Page\n/sign-in — Clerk, invite-only]
        C[Dashboard\n/dashboard]
        D[Project Status\n/dashboard/projects/id]
    end

    subgraph API["API Routes"]
        E[POST /api/projects\nValidate URL · Deduct credit · Trigger job]
        F[GET /api/projects/id\nPoll project status]
        G[GET /api/projects/id/download\nSigned storage URL]
        H[POST /api/billing/checkout\nStripe checkout session]
        I[POST /api/billing/webhook\nStripe event handler]
    end

    subgraph Trigger["Trigger.dev v3 (Background)"]
        K["book-generation task\n30-min execution guarantee\n6 pipeline stages"]
    end

    subgraph Agents["AI Agent Layer"]
        L["transcript-fetcher.ts\nyoutube-transcript"]
        M["outliner-agent.ts\nGemini 2.5 Flash"]
        N["drafter-agent.ts\nGemini 2.5 Pro + OpenAI fallback"]
        O["humanizer-agent.ts\nPass 1: 30+ patterns\nPass 2: Gemini Flash LLM"]
        P["compiler-agent.ts\n@react-pdf/renderer"]
    end

    subgraph Storage["Data Layer"]
        Q[(Supabase PostgreSQL\nusers · projects\nRLS enabled)]
        R[(Supabase Storage\nytnovel-manuscripts bucket\nSigned URLs)]
        S[Stripe\nCredit billing\nWebhook events]
        T[Clerk\nInvite-only auth\nJWT sessions]
    end

    C --> E
    D --> F
    E --> K
    K --> L --> M --> N --> O --> P
    P --> R
    K --> Q
    E --> Q
    F --> Q
    G --> R
    H --> S
    I --> Q
    T --> UI
    T --> API
```

### Pipeline Progress Breakdown

| Stage | Progress | Description |
|-------|----------|-------------|
| Transcript Fetch | 0% → 10% | Fetch and validate YouTube captions |
| Chapter Outline | 10% → 25% | Gemini Flash structures content into book chapters |
| Draft Chapters | 25% → 70% | Gemini Pro expands each chapter (runs per-chapter) |
| Humanize | 70% → 88% | Two-pass AI marker removal (runs per-chapter) |
| Generate PDF | 88% → 98% | @react-pdf/renderer builds KDP-formatted document |
| Upload | 98% → 100% | PDF uploaded to Supabase Storage |

---

## 🛠️ Tech Stack

| Layer | Technology | Version | Reason |
|-------|-----------|---------|--------|
| Framework | Next.js | 15.3 | App Router, server components, API routes |
| UI | React | 19.0 | Concurrent features, Server Actions |
| Styling | Tailwind CSS | 3.4 | Dark design system |
| Auth | Clerk | 6.x | Invite-only, JWT, Dashboard provisioning |
| Database | Supabase (PostgreSQL) | 2.45 | RLS, edge functions, storage |
| Background Jobs | Trigger.dev | 3.3 | 30-min execution beyond Vercel limit |
| AI Primary | Gemini 2.5 Flash/Pro | — | Outliner (Flash) + Drafter (Pro) |
| AI Fallback | OpenAI gpt-4o-mini | 4.x | Drafter fallback + cost control |
| AI Humanizer | Gemini 2.5 Flash | — | Pass 2 LLM rewrite |
| PDF | @react-pdf/renderer | 4.1 | React-based KDP-format PDF |
| Billing | Stripe | 16.x | Credit purchase + webhook verification |
| Transcript | youtube-transcript | 1.2 | Caption extraction without YouTube API |
| Deployment | Vercel | — | Edge network, automatic HTTPS, CI/CD |

---

## ⚡ Quick Start

### Prerequisites

- Node.js 18+
- Supabase project
- Gemini API key (Google AI Studio)
- Clerk account (invite-only auth)
- Trigger.dev project
- Stripe account (for billing)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Sam-max1/ytnovel.git
cd ytnovel

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env.local
# Fill in your credentials

# 4. Run Supabase schema
supabase db push
# or run supabase/migrations/001_initial_schema.sql manually

# 5. Start Trigger.dev listener (separate terminal)
npm run trigger:dev

# 6. Start Next.js dev server
npm run dev
# → http://localhost:3000

# 7. Forward Stripe webhooks (separate terminal)
stripe listen --forward-to localhost:3000/api/billing/webhook
```

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | ✅ | Clerk public key |
| `CLERK_SECRET_KEY` | ✅ | Clerk secret key |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Supabase admin key |
| `TRIGGER_SECRET_KEY` | ✅ | Trigger.dev project secret |
| `GEMINI_API_KEY` | ✅ | Google AI Studio key |
| `OPENAI_API_KEY` | — | OpenAI key (drafter fallback) |
| `STRIPE_SECRET_KEY` | ✅ | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | ✅ | Stripe webhook signing secret |
| `STRIPE_PRICE_STUDIO` | ✅ | Stripe Price ID — Studio tier |
| `STRIPE_PRICE_AGENCY` | ✅ | Stripe Price ID — Agency tier |
| `STRIPE_PRICE_PRO` | ✅ | Stripe Price ID — Pro tier |

---

## 📁 Project Structure

```
ytnovel/
├── src/
│   ├── agents/
│   │   ├── transcript-fetcher.ts   ★ YouTube caption extraction
│   │   ├── outliner-agent.ts       Gemini Flash → JSON BookOutline
│   │   ├── drafter-agent.ts        ★ Gemini Pro + OpenAI fallback
│   │   ├── humanizer-agent.ts      Two-pass humanization pipeline
│   │   └── compiler-agent.ts       Manuscript → PDF → Storage
│   │
│   ├── trigger/
│   │   └── book-generation.ts      ★ 30-min Trigger.dev pipeline
│   │
│   ├── lib/
│   │   ├── humanizer.ts            ★ 30+ pattern rules + audit
│   │   ├── pdf-generator.ts        ★ KDP-format PDF renderer
│   │   ├── config.ts               Env vars, credit tiers, constants
│   │   ├── supabase.ts             Anon + admin clients
│   │   └── utils.ts                URL validation, withRetry()
│   │
│   ├── app/
│   │   ├── page.tsx                Landing page
│   │   ├── dashboard/              ★ Main user dashboard
│   │   └── api/                    REST API routes
│   │
│   └── types/index.ts              All TypeScript interfaces
│
├── supabase/
│   └── migrations/001_initial_schema.sql
│
├── tests/
│   ├── unit/                       27 humanizer + 13 other tests
│   └── integration/                19 API + pipeline tests
│
└── package.json
```

---

## 🧪 Tests

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Unit tests only
npm test -- --testPathPattern=tests/unit
```

Test suite includes:
- **27 tests** — Humanizer pattern rules (all 30+ patterns covered)
- **7 tests** — Transcript fetcher URL validation + error codes
- **6 tests** — Outliner JSON parsing and validation
- **11 tests** — API credit system + status lifecycle
- **8 tests** — Humanizer → compiler E2E pipeline

---

## 🤝 Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening a pull request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 🔐 Security

See [SECURITY.md](SECURITY.md) for our security policy and how to report vulnerabilities responsibly.

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">

**⭐️ If ytnovel saved you hours of writing or helped you publish your first book, please give it a star!**

**Stars help this project grow and reach more creators who can benefit from it.**

[![Star this repo](https://img.shields.io/github/stars/Sam-max1/ytnovel?style=for-the-badge&logo=github&label=⭐%20Star%20ytnovel&color=7c3aed)](https://github.com/Sam-max1/ytnovel)

*Built with ❤️ and Gemini 2.5 Pro*

</div>
