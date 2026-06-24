# ytnovel — Architecture Design

> Multi-agent AI publishing platform: YouTube URL → KDP-ready book manuscript.

---

## System Overview

```mermaid
graph TB
    subgraph UI["Next.js 15 App Router (Vercel)"]
        A[Landing Page\n/]
        B[Sign-In Page\n/sign-in — Clerk, invite-only]
        C[Dashboard\n/dashboard]
        D[Project Status\n/dashboard/projects/id]
    end

    subgraph API["API Routes (Next.js App Router)"]
        E[POST /api/projects\nValidate URL · Deduct credit · Trigger job]
        F[GET /api/projects/id\nPoll project status]
        G[GET /api/projects/id/download\nSigned storage URL]
        H[POST /api/billing/checkout\nStripe checkout session]
        I[POST /api/billing/webhook\nStripe event handler]
        J[GET /api/health\nService health check]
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

---

## Data Flow

### Project Creation Path

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant N as Next.js API
    participant DB as Supabase DB
    participant T as Trigger.dev
    participant PL as Pipeline

    U->>N: POST /api/projects { youtube_url }
    N->>N: Validate URL (isValidYouTubeUrl)
    N->>DB: getUserCredits(userId)
    DB-->>N: credits = 5
    N->>DB: deduct_credits() [atomic SQL fn]
    DB-->>N: true
    N->>DB: INSERT INTO projects (status=pending)
    DB-->>N: { id: "uuid-123" }
    N->>T: tasks.trigger("book-generation", payload)
    T-->>N: { runId: "run_abc" }
    N->>DB: UPDATE projects SET status=processing
    N-->>U: { project_id, status, credits_remaining }
    U->>U: redirect → /dashboard/projects/uuid-123
```

### AI Pipeline Execution (Trigger.dev)

```mermaid
sequenceDiagram
    participant T as Trigger.dev Task
    participant DB as Supabase DB
    participant YT as YouTube
    participant G as Gemini API
    participant OA as OpenAI API
    participant S as Supabase Storage

    T->>DB: UPDATE progress=2%, "Fetching transcript..."
    T->>YT: fetchTranscript(videoId)
    YT-->>T: raw segments + full_text
    T->>DB: UPDATE progress=10%, title="..."

    T->>DB: UPDATE progress=12%, "Structuring chapters..."
    T->>G: generateContent(transcript) [Flash]
    G-->>T: JSON BookOutline {chapters[]}
    T->>DB: UPDATE progress=25%, chapter_count=8

    loop For each chapter (8x)
        T->>DB: UPDATE progress=N%, "Drafting chapter X..."
        T->>G: generateContent(chapterOutline) [Pro]
        alt Gemini fails
            T->>OA: chat.completions.create() [gpt-4o-mini]
            OA-->>T: chapter text
        else Gemini succeeds
            G-->>T: chapter text
        end
        T->>DB: UPDATE progress=N+5%
    end

    loop For each chapter (humanize)
        T->>T: humanizeText(content) [Pass 1: 30+ patterns]
        T->>G: generateContent(humanized) [Flash — Pass 2]
        G-->>T: natural voice rewrite
    end

    T->>DB: UPDATE progress=88%, "Generating KDP-ready PDF..."
    T->>T: generateManuscriptPDF(manuscript) [@react-pdf]
    T->>S: upload PDF to ytnovel-manuscripts/{project_id}/manuscript.pdf
    S-->>T: publicUrl
    T->>DB: UPDATE status=completed, progress=100%, output_url=publicUrl
```

### Status Polling Flow (UI)

```mermaid
sequenceDiagram
    participant B as Browser (Status Page)
    participant N as Next.js API
    participant DB as Supabase DB

    loop Every 3 seconds (until completed/failed)
        B->>N: GET /api/projects/{id}
        N->>DB: SELECT * FROM projects WHERE id=? AND user_id=?
        DB-->>N: { status, progress_pct, status_message, ... }
        N-->>B: { project }
        B->>B: Update progress bar + status message
        alt status === "completed"
            B->>B: Show download button
            B->>B: Stop polling
        else status === "failed"
            B->>B: Show error + refund confirmation
            B->>B: Stop polling
        end
    end
```

### Credit Purchase Flow

```mermaid
sequenceDiagram
    participant U as User
    participant N as Next.js API
    participant ST as Stripe
    participant WH as Webhook Handler
    participant DB as Supabase DB

    U->>N: POST /api/billing/checkout { tier: "studio" }
    N->>ST: sessions.create(price_id, metadata={user_id, credits=10})
    ST-->>N: { url: "https://checkout.stripe.com/..." }
    N-->>U: { checkout_url }
    U->>ST: Complete payment (card 4242...)
    ST->>WH: POST /api/billing/webhook (checkout.session.completed)
    WH->>WH: constructEvent(signature) — HMAC verify
    WH->>DB: rpc("add_credits", {user_id, amount=10})
    DB-->>WH: credits += 10
    ST->>U: Redirect → /dashboard?payment=success
```

---

## Component Descriptions

| Component | File | Responsibility |
|---|---|---|
| **Root Layout** | `src/app/layout.tsx` | ClerkProvider, global metadata, background glows |
| **Landing Page** | `src/app/page.tsx` | Marketing page: hero, features, steps, pricing |
| **Sign-In** | `src/app/sign-in/[[...sign-in]]/page.tsx` | Clerk `<SignIn>` with sign-up hidden (invite-only) |
| **Dashboard** | `src/app/dashboard/page.tsx` | Server component, credit + project fetch, URL input |
| **Status Page** | `src/app/dashboard/projects/[id]/page.tsx` | Client component, 3s polling, animated tracker |
| **Auth Middleware** | `middleware.ts` | Clerk middleware, protects /dashboard + /api routes |
| **Projects API** | `src/app/api/projects/route.ts` | GET list, POST create + trigger job |
| **Project API** | `src/app/api/projects/[id]/route.ts` | GET single project (ownership enforced) |
| **Download API** | `src/app/api/projects/[id]/download/route.ts` | Generates 1hr signed Supabase Storage URL |
| **Checkout API** | `src/app/api/billing/checkout/route.ts` | Stripe checkout session creation |
| **Webhook API** | `src/app/api/billing/webhook/route.ts` | Stripe signature verify + credit increment |
| **Health API** | `src/app/api/health/route.ts` | Supabase + AI provider health check |
| **Transcript Fetcher** | `src/agents/transcript-fetcher.ts` | YouTube caption extraction, typed error codes |
| **Outliner Agent** | `src/agents/outliner-agent.ts` | Gemini Flash → JSON BookOutline |
| **Drafter Agent** | `src/agents/drafter-agent.ts` | Gemini Pro + OpenAI fallback → Chapter prose |
| **Humanizer Agent** | `src/agents/humanizer-agent.ts` | Two-pass humanization (patterns + LLM rewrite) |
| **Compiler Agent** | `src/agents/compiler-agent.ts` | Manuscript assembly → PDF → Storage upload |
| **Trigger.dev Task** | `src/trigger/book-generation.ts` | 6-stage orchestration, progress updates, refunds |
| **Humanizer Engine** | `src/lib/humanizer.ts` | 30+ pattern rules, `auditAIMarkers()` |
| **PDF Generator** | `src/lib/pdf-generator.ts` | `@react-pdf/renderer` KDP-format document |
| **Supabase Client** | `src/lib/supabase.ts` | Anon + service role clients, typed helpers |
| **Config** | `src/lib/config.ts` | All env vars, credit tiers, pipeline constants |
| **Utils** | `src/lib/utils.ts` | `cn()`, YouTube URL validation, `withRetry()` |
| **Types** | `src/types/index.ts` | All shared TypeScript interfaces |
| **DB Schema** | `supabase/migrations/001_initial_schema.sql` | Tables, RLS, functions, triggers |
| **Test Spec** | `YTNOVEL_UNIT_INTEGRATION_TEST.md` | 12 test suites with runnable commands |

---

## Technology Stack

| Layer | Technology | Version | Reason |
|---|---|---|---|
| Framework | Next.js | 15.3.3 | App Router, server components, API routes |
| UI | React | 19.0 | Concurrent features, Server Actions |
| Styling | Tailwind CSS | 3.4 | Utility-first dark design system |
| Auth | Clerk | 6.x | Invite-only, JWT, Clerk Dashboard provisioning |
| Database | Supabase (PostgreSQL) | 2.45 | RLS, edge functions, storage |
| Background Jobs | Trigger.dev | 3.3 | 30-min execution guarantee beyond Vercel limit |
| AI Primary | Gemini 2.5 Flash/Pro | — | Outliner (Flash) + Drafter (Pro) |
| AI Fallback | OpenAI gpt-4o-mini | 4.x | Drafter fallback + cost control |
| AI Humanizer | Gemini 2.5 Flash | — | Pass 2 LLM rewrite |
| PDF | @react-pdf/renderer | 4.1 | React-based KDP-format PDF generation |
| Billing | Stripe | 16.x | Credit purchase + webhook verification |
| Transcript | youtube-transcript | 1.2 | Caption extraction without YouTube API key |
| Deployment | Vercel | — | Edge network, automatic HTTPS, CI/CD |

---

## Anti-AI Humanizer Engine

The humanizer applies **two passes** to every chapter:

### Pass 1 — Deterministic Pattern Scrubbing

30+ regex rules in `src/lib/humanizer.ts`, applied in order:

```
text → [em-dash-to-comma]
     → [it-is-worth-noting removal] × 8 copula patterns
     → [groundbreaking → significant] × 8 promo vocab
     → [Furthermore removal] × 7 filler openers
     → [as-an-ai removal] × 3 AI persona patterns
     → [Interestingly removal] × 3 adverb starters
     → [unlock the power of → use] × 4 trope patterns
     → [double-space cleanup]
     → [capitalize sentence start after removal]
     → [trailing whitespace]
```

### Pass 2 — LLM Natural Voice Rewrite

Gemini 2.5 Flash rewrite with strict system prompt prohibitions (same 30+ rules listed explicitly). Pass 2 is non-fatal — if it fails, Pass 1 output is used.

### Audit

`auditAIMarkers()` runs after both passes. If markers are detected in Pass 2 output, Pass 1 runs again.

---

## Directory Structure

```
ytnovel/
├── package.json                      Next.js 15 + all dependencies
├── next.config.ts                    Next.js config
├── tailwind.config.ts                Dark design system tokens
├── tsconfig.json                     TypeScript config + path aliases
├── middleware.ts                     ★ Clerk auth middleware (invite-only)
├── jest.config.ts                    Jest + ts-jest config
├── .env.example                      All required env vars documented
├── .gitignore
├── LICENSE                           MIT
│
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql    Tables, RLS, SQL functions, triggers
│   └── seed.sql                      Dev seed data
│
├── src/
│   ├── types/
│   │   └── index.ts                  ★ All TypeScript interfaces
│   │
│   ├── lib/
│   │   ├── config.ts                 Env vars, pipeline constants, credit tiers
│   │   ├── utils.ts                  cn(), URL validation, withRetry(), countWords()
│   │   ├── supabase.ts               Anon + admin clients, typed helpers
│   │   ├── humanizer.ts              ★ 30+ pattern rules, auditAIMarkers()
│   │   └── pdf-generator.ts          ★ @react-pdf/renderer KDP document
│   │
│   ├── agents/
│   │   ├── transcript-fetcher.ts     YouTube caption extraction + error codes
│   │   ├── outliner-agent.ts         Gemini Flash → JSON BookOutline
│   │   ├── drafter-agent.ts          Gemini Pro + OpenAI fallback → Chapter
│   │   ├── humanizer-agent.ts        Two-pass humanization pipeline
│   │   └── compiler-agent.ts         Manuscript assembly + PDF + Storage upload
│   │
│   ├── trigger/
│   │   ├── book-generation.ts        ★ 30-min Trigger.dev pipeline task
│   │   └── index.ts                  Task registry
│   ├── trigger.config.ts             Trigger.dev project config
│   │
│   ├── app/
│   │   ├── globals.css               Dark design system + animations
│   │   ├── layout.tsx                Root layout + ClerkProvider + SEO
│   │   ├── page.tsx                  Landing page
│   │   ├── sign-in/[[...sign-in]]/
│   │   │   └── page.tsx              Invite-only Clerk sign-in
│   │   ├── dashboard/
│   │   │   ├── page.tsx              ★ Main dashboard (server component)
│   │   │   └── projects/[id]/
│   │   │       └── page.tsx          Project status (client, 3s polling)
│   │   └── api/
│   │       ├── projects/
│   │       │   ├── route.ts          GET list + POST create
│   │       │   └── [id]/
│   │       │       ├── route.ts      GET single project
│   │       │       └── download/
│   │       │           └── route.ts  Signed storage URL
│   │       ├── billing/
│   │       │   ├── checkout/route.ts Stripe checkout session
│   │       │   └── webhook/route.ts  ★ Stripe HMAC verification + credit add
│   │       └── health/route.ts       Service health check
│   │
│   └── components/
│       ├── ui/
│       │   ├── button.tsx            Button variants
│       │   ├── card.tsx              Glass card + sub-components
│       │   └── badge.tsx             StatusBadge + Progress + Modal
│       ├── navigation/
│       │   └── navbar.tsx            Logo + credits + Clerk user button
│       ├── landing/
│       │   ├── hero.tsx              Headline + video-to-book bridge
│       │   ├── features.tsx          Bento grid (6 features)
│       │   ├── steps.tsx             6-step process visualizer
│       │   └── pricing.tsx           4-tier pricing table + Stripe checkout
│       └── dashboard/
│           ├── url-input.tsx         URL validation + credit confirmation modal
│           └── project-card.tsx      ProjectCard + StatusTracker + EmptyState
│
└── tests/
    ├── unit/
    │   ├── humanizer.test.ts         27 tests — all 30+ pattern rules
    │   ├── transcript-fetcher.test.ts 7 tests — URL validation + error codes
    │   └── outliner-agent.test.ts    6 tests — JSON parsing + validation
    └── integration/
        ├── api-projects.test.ts      11 tests — credit system + status lifecycle
        └── pipeline.test.ts          8 tests — humanizer → compiler E2E
```

---

## Deployment

### Vercel (Production)

```bash
# 1. Connect GitHub repo to Vercel
# 2. Set all environment variables in Vercel Dashboard
# 3. Deploy — automatic HTTPS, CDN, edge functions

# Required env vars for production:
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
CLERK_SECRET_KEY
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
SUPABASE_STORAGE_BUCKET
TRIGGER_SECRET_KEY
NEXT_PUBLIC_TRIGGER_PUBLIC_API_KEY
TRIGGER_PROJECT_REF
GEMINI_API_KEY
OPENAI_API_KEY
STRIPE_SECRET_KEY
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PRICE_STUDIO
STRIPE_PRICE_AGENCY
STRIPE_PRICE_PRO
NEXT_PUBLIC_APP_URL
```

### Local Development

```bash
# 1. Clone and install
git clone <repo>
cd ytnovel
npm install

# 2. Configure environment
cp .env.example .env.local
# Fill in your credentials

# 3. Run Supabase schema
supabase db push   # or run 001_initial_schema.sql manually

# 4. Start Trigger.dev listener (separate terminal)
npm run trigger:dev

# 5. Start Next.js dev server
npm run dev
# → http://localhost:3000

# 6. Forward Stripe webhooks (separate terminal)
stripe listen --forward-to localhost:3000/api/billing/webhook
```

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | ✅ | Clerk public key |
| `CLERK_SECRET_KEY` | ✅ | Clerk secret key (server-side) |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Supabase admin key (server-side only) |
| `SUPABASE_STORAGE_BUCKET` | — | Storage bucket name (default: ytnovel-manuscripts) |
| `TRIGGER_SECRET_KEY` | ✅ | Trigger.dev project secret |
| `TRIGGER_PROJECT_REF` | ✅ | Trigger.dev project reference |
| `GEMINI_API_KEY` | ✅ | Google AI Studio key |
| `OPENAI_API_KEY` | — | OpenAI key (drafter fallback) |
| `STRIPE_SECRET_KEY` | ✅ | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | ✅ | Stripe webhook signing secret |
| `STRIPE_PRICE_STUDIO` | ✅ | Stripe Price ID for Studio tier |
| `STRIPE_PRICE_AGENCY` | ✅ | Stripe Price ID for Agency tier |
| `STRIPE_PRICE_PRO` | ✅ | Stripe Price ID for Pro tier |
| `NEXT_PUBLIC_APP_URL` | — | App base URL (default: http://localhost:3000) |
| `CREDITS_PER_JOB` | — | Credits per generation (default: 1) |
| `CHAPTER_TARGET_WORDS` | — | Target words per chapter (default: 2000) |
