/**
 * ytnovel — Supabase Client
 *
 * Two clients:
 *   - `supabase`        → anon key, safe for client-side and server components
 *   - `supabaseAdmin`   → service role key, server-side only (mutations, bypasses RLS)
 */

import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY } from "@/lib/config";

// ============================================================================
// Database type definition (matches schema in supabase/migrations/)
// ============================================================================

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          credits: number;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          credits?: number;
          created_at?: string;
        };
        Update: {
          email?: string;
          credits?: number;
        };
      };
      projects: {
        Row: {
          id: string;
          user_id: string;
          source_url: string;
          title: string | null;
          status: string;
          status_message: string | null;
          progress_pct: number;
          chapter_count: number | null;
          word_count: number | null;
          output_url: string | null;
          error_message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          source_url: string;
          title?: string | null;
          status?: string;
          status_message?: string | null;
          progress_pct?: number;
          chapter_count?: number | null;
          word_count?: number | null;
          output_url?: string | null;
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string | null;
          status?: string;
          status_message?: string | null;
          progress_pct?: number;
          chapter_count?: number | null;
          word_count?: number | null;
          output_url?: string | null;
          error_message?: string | null;
          updated_at?: string;
        };
      };
    };
  };
}

// ============================================================================
// Client Instances
// ============================================================================

/**
 * Public Supabase client — uses anon key, respects RLS policies.
 * Safe to use in React Server Components and client components.
 */
export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Admin Supabase client — uses service role key, BYPASSES RLS.
 * SERVER-SIDE ONLY. Never expose in client components.
 *
 * Use for:
 *   - Trigger.dev background tasks (no user session)
 *   - Stripe webhooks (server-side credit updates)
 *   - Health checks
 */
export const supabaseAdmin = createClient<Database>(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

// ============================================================================
// Typed Helper Functions
// ============================================================================

/**
 * Get or create a user record in Supabase.
 * Called after Clerk auth — syncs the user to our DB.
 */
export async function upsertUser(
  clerkUserId: string,
  email: string
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("users")
    .upsert(
      { id: clerkUserId, email, credits: 1 },
      { onConflict: "id", ignoreDuplicates: true }
    );
  if (error) {
    throw new Error(`Failed to upsert user: ${error.message}`);
  }
}

/**
 * Get a user's current credit balance.
 * Returns null if user does not exist.
 */
export async function getUserCredits(userId: string): Promise<number | null> {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("credits")
    .eq("id", userId)
    .single();
  if (error) return null;
  return data?.credits ?? null;
}

/**
 * Decrement a user's credits by the given amount.
 * Uses a safe SQL check to prevent negative balances.
 */
export async function deductCredits(
  userId: string,
  amount: number = 1
): Promise<boolean> {
  const { data, error } = await supabaseAdmin.rpc("deduct_credits", {
    p_user_id: userId,
    p_amount: amount,
  });
  if (error) return false;
  return data === true;
}

/**
 * Increment a user's credits (after successful Stripe payment).
 */
export async function addCredits(userId: string, amount: number): Promise<void> {
  const { error } = await supabaseAdmin.rpc("add_credits", {
    p_user_id: userId,
    p_amount: amount,
  });
  if (error) {
    throw new Error(`Failed to add credits: ${error.message}`);
  }
}

/**
 * Update a project's progress fields — used by Trigger.dev during pipeline.
 */
export async function updateProjectProgress(
  projectId: string,
  update: Database["public"]["Tables"]["projects"]["Update"]
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("projects")
    .update({ ...update, updated_at: new Date().toISOString() })
    .eq("id", projectId);
  if (error) {
    throw new Error(`Failed to update project ${projectId}: ${error.message}`);
  }
}
