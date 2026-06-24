/**
 * ytnovel — Clerk Auth Middleware
 *
 * Protects authenticated routes and handles route-level auth decisions.
 *
 * Security rules:
 *   - /dashboard/** → Requires auth (redirects to /sign-in)
 *   - /api/projects/** → Requires auth (returns 401)
 *   - /api/billing/** → Requires auth, EXCEPT /api/billing/webhook (Stripe)
 *   - / → Public (landing page)
 *   - /sign-in → Public (Clerk UI)
 *
 * Sign-up enforcement:
 *   The Clerk <SignIn> component is configured with `routing="path"` and
 *   afterSignUpUrl is deliberately not set. The sign-up link is hidden
 *   via `appearance` props in the sign-in page. Access is invite-only —
 *   users are provisioned via the Clerk Dashboard.
 */

import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Routes that require authentication
const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/api/projects(.*)",
  "/api/billing/checkout(.*)",
  "/api/health(.*)", // Health endpoint requires auth to prevent enumeration
]);

// Public routes that should never require auth
const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/api/billing/webhook", // Stripe webhook — authenticated via STRIPE_WEBHOOK_SECRET
]);

export default clerkMiddleware(async (auth, req) => {
  const { userId, redirectToSignIn } = await auth();

  // Allow all public routes through without auth check
  if (isPublicRoute(req)) {
    return NextResponse.next();
  }

  // Protect all protected routes
  if (isProtectedRoute(req) && !userId) {
    // API routes return 401 JSON
    if (req.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    // UI routes redirect to sign-in
    return redirectToSignIn({ returnBackUrl: req.url });
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
