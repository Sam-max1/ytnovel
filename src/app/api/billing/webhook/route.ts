/**
 * ytnovel — Stripe Webhook Handler
 * POST /api/billing/webhook
 *
 * Handles Stripe events and increments user credits on successful payment.
 * Authenticated via STRIPE_WEBHOOK_SECRET — NOT via Clerk.
 */

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { supabaseAdmin } from "@/lib/supabase";
import { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET } from "@/lib/config";

// Disable body parsing — Stripe requires raw body for signature verification
export const config = {
  api: { bodyParser: false },
};

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!STRIPE_SECRET_KEY || !STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "Stripe not configured" },
      { status: 503 }
    );
  }

  const stripe = new Stripe(STRIPE_SECRET_KEY);
  const rawBody = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig) {
    return NextResponse.json(
      { error: "Missing Stripe signature header" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error("[webhook] Stripe signature verification failed:", err);
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${String(err)}` },
      { status: 400 }
    );
  }

  // Handle checkout completed event
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.user_id;
    const creditsStr = session.metadata?.credits;

    if (!userId || !creditsStr) {
      console.error("[webhook] Missing metadata in checkout session:", session.id);
      return NextResponse.json({ received: true }); // Don't fail Stripe
    }

    const credits = parseInt(creditsStr, 10);
    if (isNaN(credits) || credits <= 0) {
      console.error("[webhook] Invalid credits value:", creditsStr);
      return NextResponse.json({ received: true });
    }

    // Add credits to user
    const { error } = await supabaseAdmin.rpc("add_credits", {
      p_user_id: userId,
      p_amount: credits,
    });

    if (error) {
      console.error(
        `[webhook] Failed to add ${credits} credits to user ${userId}:`,
        error
      );
      // Return 500 to trigger Stripe retry
      return NextResponse.json(
        { error: "Failed to process credit update" },
        { status: 500 }
      );
    }

    console.log(
      `[webhook] Added ${credits} credits to user ${userId} after successful payment`
    );
  }

  return NextResponse.json({ received: true });
}
