# Contributing to ytnovel

Thank you for your interest in contributing to ytnovel! We welcome bug reports, feature suggestions, documentation improvements, and code contributions.

## Code of Conduct

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md). We are committed to a welcoming environment for all contributors.

## How to Contribute

### 1. Reporting Bugs

If you find a bug, create a GitHub issue with:

- **Clear title**: Describe the bug in one sentence
- **Description**: What you expected vs. what happened
- **Steps to reproduce**: Exact steps to reproduce the issue
- **Environment**: Node version, OS, browser (if UI bug)
- **Logs**: Error messages or stack traces

**Example:**

```
Title: Credit not refunded after Trigger.dev timeout

Description:
When a job times out after 30 minutes, the user's credit is not refunded.

Steps:
1. Submit a YouTube URL with a very long video
2. Wait for the Trigger.dev job to timeout
3. Observe credit balance unchanged in dashboard

Environment:
Node: 18.18.0 | OS: macOS | Trigger.dev: 3.3.0
```

### 2. Suggesting Features

Open an issue with:

- **Clear title**: Feature description
- **Motivation**: Why this feature would be useful
- **Proposed solution**: How it could work
- **Out-of-scope check**: Does it conflict with the spec constraints?

**Example:**

```
Title: Add batch URL processing for Agency/Pro tiers

Motivation:
Agency users want to submit multiple YouTube URLs and generate books in parallel.

Proposed Solution:
Add a batch input UI that accepts up to 5 URLs at once, queues separate
Trigger.dev jobs for each, and shows progress per book.
```

### 3. Pull Requests

#### Before Starting

1. **Fork** the repository
2. **Create a branch** from `main`:
   ```bash
   git checkout -b feature/batch-url-processing
   git checkout -b fix/credit-refund-timeout
   ```

3. **Set up development environment**:
   ```bash
   node --version   # Must be 18.18.0+
   npm install
   cp .env.example .env.local
   # Fill in your development credentials
   ```

#### During Development

1. **Write TypeScript**:
   - Follow the existing type patterns in `src/types/index.ts`
   - All functions should have explicit return types
   - No `any` types — use proper interfaces

   ```typescript
   // Good: Explicit types, proper error class
   export async function draftChapter(
     chapter: ChapterOutline,
     outline: BookOutline,
     fullTranscript: string
   ): Promise<Chapter> {
     // implementation
   }

   // Bad
   async function draftChapter(chapter, outline, transcript) {
     // no types
   }
   ```

2. **Add tests**:
   ```bash
   # Add tests to the appropriate directory
   tests/unit/          # Pure function tests
   tests/integration/   # Multi-module tests with mocks

   # Run tests
   npm test

   # Run in watch mode
   npm run test:watch
   ```

3. **Format and lint**:
   ```bash
   npm run format     # Prettier
   npm run lint       # ESLint
   npm run typecheck  # TypeScript strict check
   ```

4. **Update documentation**:
   - Update `README.md` if behavior changes
   - Add JSDoc comments to new functions
   - Update `CHANGELOG.md`

#### Before Submitting

```bash
# Full pre-submit checklist
npm run typecheck
npm run lint
npm test
npm run build   # Ensure production build passes
```

#### PR Template

```markdown
## Description
[Describe what changed and why]

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation

## Related Issues
Fixes #[issue number]

## Testing
- [ ] Added unit tests
- [ ] Added integration tests
- [ ] Tested locally with valid YouTube URL
- [ ] Trigger.dev job completes successfully

## Checklist
- [ ] TypeScript strict passes
- [ ] ESLint passes
- [ ] No hardcoded credentials
- [ ] .env.example updated (if new env vars added)
- [ ] CHANGELOG.md updated
```

## Development Guidelines

### Architecture Constraints

Refer to [YTNOVEL_ARCHITECTURE_DESIGN.md](YTNOVEL_ARCHITECTURE_DESIGN.md) for the full system design. Key constraints:

1. **No synchronous AI pipeline** — All AI work must run in the Trigger.dev `book-generation` task
2. **Credit atomicity** — Credits must be deducted via the `deduct_credits` PostgreSQL function, never direct SQL
3. **Humanizer pass** — All AI-generated chapter content must pass through `humanizeText()` before PDF compilation
4. **Invite-only auth** — Never add sign-up routes or un-hide the Clerk sign-up link

### AI Agent Guidelines

When modifying AI agents:

- **System prompts** go in the module constant at the top of the agent file
- **Retry logic** uses the `withRetry()` helper from `@/lib/utils`
- **Model selection** references constants from `@/lib/config`, not hardcoded strings
- **Error classes** extend `Error` with a descriptive name: `class OutlinerAgentError extends Error`

### Humanizer Rule Additions

To add a new humanizer pattern, add an entry to `HUMANIZER_PATTERNS` in `src/lib/humanizer.ts`:

```typescript
{
  name: "my-new-pattern",         // kebab-case ID
  description: "What it removes/replaces",
  pattern: /your-regex-here/g,   // Always use /g flag
  replacement: "replacement",
},
```

Then add a corresponding test in `tests/unit/humanizer.test.ts`.

### Commit Guidelines

```bash
# Conventional commit format
git commit -m "feat: add batch URL processing for Agency tier

- Add BatchUrlInput component with up to 5 URL fields
- Queue separate book-generation tasks per URL
- Show per-book progress in dashboard grid"

# Avoid
git commit -m "fix stuff"
git commit -m "WIP"
```

## Review Process

1. A maintainer will review your PR within 1–2 weeks
2. CI must pass (TypeScript + ESLint + Jest)
3. Code review comments will be addressed
4. Once approved, PR will be merged via squash
5. Your contribution will be acknowledged in `CHANGELOG.md`

## Questions?

- **GitHub Issues**: For project questions
- **Security Issues**: See [SECURITY.md](SECURITY.md) for private disclosure

Thank you for making ytnovel better! 🚀
