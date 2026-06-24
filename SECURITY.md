# Security Policy

## Supported Versions

We actively maintain security updates for the following versions:

| Version | Supported          |
|---------|-------------------|
| 1.0.x   | ✅ Yes            |
| < 1.0   | ❌ No             |

## Reporting Security Issues

**Do not** open public issues for security vulnerabilities. This platform handles user billing and API keys.

### 1. Report Privately

Send a private report via GitHub's Security Advisory system or direct message with:

- **Subject**: `[SECURITY] ytnovel Vulnerability Report`
- **Description**: Clear explanation of the vulnerability
- **Steps to reproduce**: Exact steps to reproduce the issue
- **Impact**: Potential impact and severity
- **Suggested fix**: If you have a solution (optional)

### 2. What to Include

```
Title: [Brief description]
Severity: Critical/High/Medium/Low
Affected Component: [e.g., billing webhook, auth middleware, PDF generator]
Affected Versions: [Version range]
Discovered by: [Your name/username]

Description:
[Detailed explanation]

Steps to Reproduce:
1. [Step 1]
2. [Step 2]

Impact:
[What could an attacker do]

Suggested Fix:
[Optional]
```

### 3. Response Timeline

We commit to:

- **Acknowledge** receipt within 48 hours
- **Confirm** vulnerability within 7 days
- **Release patch** within 30 days (sooner if critical)
- **Public disclosure** after patch is released

## Security Architecture

### Authentication — Invite-Only Enforcement

ytnovel is an **invite-only platform**. The following enforcements prevent unauthorized account creation:

1. **Clerk `<SignIn>` component**: `footerAction` and `footerActionLink` elements with `__signUp` variant are hidden via `appearance` props
2. **CSS override**: `.cl-footerAction__signUp { display: none }` in `globals.css`
3. **Clerk Dashboard**: Sign-up is disabled at the application level in Clerk settings
4. **No sign-up URL**: There is no `/sign-up` route in the application

### API Security

```typescript
// All project routes require Clerk authentication
const { userId } = await auth();
if (!userId) {
  return NextResponse.json({ error: "Authentication required" }, { status: 401 });
}

// RLS enforces ownership at the DB level
.eq("user_id", userId) // Always filter by authenticated user
```

### Stripe Webhook Security

```typescript
// Webhook signature verification (HMAC-SHA256)
const event = stripe.webhooks.constructEvent(rawBody, sig, STRIPE_WEBHOOK_SECRET);
```

Never rely on metadata alone — always verify the Stripe signature.

### Credit System Security

Credits are modified only via PostgreSQL functions with `SECURITY DEFINER`:

```sql
-- Atomic credit deduction — prevents race conditions
CREATE FUNCTION deduct_credits(p_user_id TEXT, p_amount INTEGER)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER AS $$
  -- Uses FOR UPDATE lock to prevent concurrent deductions
$$;
```

### Supabase RLS Policies

All tables have Row Level Security enabled. Users can only read/write their own rows:

```sql
CREATE POLICY "projects_select_own" ON public.projects
  FOR SELECT USING (auth.uid()::text = user_id);
```

The `supabaseAdmin` client (service role key) bypasses RLS — it is **never** exposed to the client side.

## Security Best Practices

### Deployment

1. **Use HTTPS**: Always deploy behind HTTPS (Vercel handles this automatically)
2. **Environment Variables**: Never commit `.env.local` or expose service role keys
3. **Webhook Secrets**: Use distinct, randomly generated secrets for each environment
4. **CORS**: Next.js API routes are server-side — CORS is not a concern for same-origin usage

### Configuration

```bash
# .env.local (never commit this)
SUPABASE_SERVICE_ROLE_KEY=eyJ...    # Server-side only
STRIPE_SECRET_KEY=sk_live_...       # Server-side only
STRIPE_WEBHOOK_SECRET=whsec_...     # Server-side only
GEMINI_API_KEY=AIzaSy...            # Server-side only
OPENAI_API_KEY=sk-...               # Server-side only
```

### Input Validation

All YouTube URLs are validated before processing:

```typescript
import { isValidYouTubeUrl } from "@/lib/utils";
if (!isValidYouTubeUrl(youtube_url)) {
  return NextResponse.json({ error: "Invalid YouTube URL" }, { status: 400 });
}
```

## Vulnerability Scanning

We recommend:

- **`npm audit`**: Check dependencies for known vulnerabilities
  ```bash
  npm audit
  npm audit fix
  ```

- **Dependabot**: Enable in GitHub repository settings for automatic dependency scanning

- **Vercel Security**: Deploy to Vercel for automatic HTTPS, DDoS protection, and edge security

## Third-Party Dependencies

| Library | Purpose | Security Notes |
|---------|---------|----------------|
| `@clerk/nextjs` | Authentication | SOC2 certified, invite-only enforced |
| `@supabase/supabase-js` | Database | RLS enabled on all tables |
| `stripe` | Billing | Webhook signature verification required |
| `@trigger.dev/sdk` | Background jobs | No user data stored in job payloads beyond IDs |
| `@google/generative-ai` | AI generation | Only transcripts/outlines sent — no PII |
| `openai` | AI fallback | Only chapter content sent — no user PII |
| `youtube-transcript` | Transcript fetching | Public videos only; no credentials stored |

---

Thank you for helping keep ytnovel secure! 🔒
