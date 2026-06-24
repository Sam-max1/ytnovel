/**
 * ytnovel — Stripe Billing Checkout Route
 * POST /api/billing/checkout — Create a Stripe checkout session
 */

import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import {
  STRIPE_SECRET_KEY,
  APP_URL,
  CREDIT_TIERS,
} from "@/lib/config";
import type { CheckoutRequest } from "@/types";

export async function POST(req: NextRequest): Promise<NextResponse> {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  if (!STRIPE_SECRET_KEY) {
    return NextResponse.json(
      { error: "Billing is not configured" },
      { status: 503 }
    );
  }

  let body: CheckoutRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { tier } = body;
  const tierConfig = CREDIT_TIERS.find((t) => t.id === tier);

  if (!tierConfig || !tierConfig.stripe_price_id) {
    return NextResponse.json(
      { error: `Invalid tier: ${tier}` },
      { status: 400 }
    );
  }

  const stripe = new Stripe(STRIPE_SECRET_KEY);

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    line_items: [
      {
        price: tierConfig.stripe_price_id,
        quantity: 1,
      },
    ],
    mode: "payment",
    success_url: `${APP_URL}/dashboard?payment=success&tier=${tier}`,
    cancel_url: `${APP_URL}/dashboard?payment=cancelled`,
    metadata: {
      user_id: userId,
      tier,
      credits: tierConfig.credits.toString(),
    },
    allow_promotion_codes: true,
  });

  if (!session.url) {
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }

  return NextResponse.json({ checkout_url: session.url });
}
