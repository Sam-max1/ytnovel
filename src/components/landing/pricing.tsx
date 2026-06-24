/**
 * ytnovel — Pricing Table
 */

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CREDIT_TIERS } from "@/lib/config";

export function Pricing() {
  const [loading, setLoading] = useState<string | null>(null);

  async function handlePurchase(tierId: string) {
    if (tierId === "free") {
      window.location.href = "/dashboard";
      return;
    }
    setLoading(tierId);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier: tierId }),
      });
      if (res.ok) {
        const data = await res.json();
        window.location.href = data.checkout_url;
      } else if (res.status === 401) {
        window.location.href = "/sign-in";
      }
    } catch {
      // ignore
    } finally {
      setLoading(null);
    }
  }

  return (
    <section
      id="pricing"
      className="py-24 relative"
      aria-labelledby="pricing-heading"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-14">
          <div
            className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold mb-4"
            style={{
              background: "rgba(124, 58, 237, 0.10)",
              border: "1px solid rgba(124, 58, 237, 0.25)",
              color: "#c4b5fd",
            }}
          >
            Simple pricing
          </div>
          <h2
            id="pricing-heading"
            className="text-4xl font-bold text-white mb-4"
          >
            One credit per book.
            <br />
            <span className="text-gradient">No surprises.</span>
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto">
            Each credit generates one complete KDP-ready book from one YouTube video.
            Buy only what you need.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CREDIT_TIERS.map((tier) => (
            <div
              key={tier.id}
              className="glass-card p-6 flex flex-col relative"
              style={
                tier.highlighted
                  ? {
                      borderColor: "rgba(124, 58, 237, 0.5)",
                      boxShadow: "0 0 30px rgba(124, 58, 237, 0.2)",
                    }
                  : {}
              }
            >
              {/* Most popular badge */}
              {tier.highlighted && (
                <div
                  className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-xs font-bold"
                  style={{
                    background: "linear-gradient(135deg, #7c3aed, #6d28d9)",
                    color: "white",
                  }}
                >
                  Most popular
                </div>
              )}

              {/* Tier name */}
              <div className="mb-4">
                <h3 className="text-base font-semibold text-white mb-1">{tier.name}</h3>
                <div className="flex items-baseline gap-1">
                  {tier.price_usd === 0 ? (
                    <span className="text-3xl font-bold text-white">Free</span>
                  ) : (
                    <>
                      <span className="text-3xl font-bold text-white">
                        ${tier.price_usd}
                      </span>
                      <span className="text-slate-400 text-sm">one-time</span>
                    </>
                  )}
                </div>
                <div className="text-sm text-purple-400 mt-1 font-medium">
                  {tier.credits} book credit{tier.credits !== 1 ? "s" : ""}
                </div>
              </div>

              {/* Divider */}
              <div className="h-px bg-white/5 mb-4" />

              {/* Features */}
              <ul className="space-y-2.5 flex-1 mb-6">
                {tier.features.map((feature, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <svg
                      className="h-4 w-4 text-purple-400 flex-shrink-0 mt-0.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span className="text-sm text-slate-300">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA Button */}
              <Button
                variant={tier.highlighted ? "primary" : "secondary"}
                className="w-full"
                loading={loading === tier.id}
                onClick={() => handlePurchase(tier.id)}
                id={`pricing-cta-${tier.id}`}
              >
                {tier.price_usd === 0 ? "Get started free" : `Buy ${tier.name}`}
              </Button>
            </div>
          ))}
        </div>

        {/* Guarantee note */}
        <p className="text-center text-slate-500 text-sm mt-8">
          Credit refunded automatically if generation fails. Secure payments via Stripe.
        </p>
      </div>
    </section>
  );
}
