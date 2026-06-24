-- ============================================================================
-- ytnovel — Initial Database Schema
-- Migration: 001_initial_schema.sql
-- Run: supabase db push
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- TABLES
-- ============================================================================

-- Users table (synced from Clerk via upsertUser())
CREATE TABLE IF NOT EXISTS public.users (
  id          TEXT PRIMARY KEY,           -- Clerk user ID (e.g., user_2abc123)
  email       TEXT NOT NULL UNIQUE,
  credits     INTEGER NOT NULL DEFAULT 1  -- Free tier gets 1 credit on signup
                CHECK (credits >= 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.users IS
  'ytnovel users — synced from Clerk auth. Credits gate book generation.';

-- Projects table (one row per YouTube video → book job)
CREATE TABLE IF NOT EXISTS public.projects (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  source_url      TEXT NOT NULL,
  title           TEXT,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  status_message  TEXT,
  progress_pct    INTEGER NOT NULL DEFAULT 0
                    CHECK (progress_pct BETWEEN 0 AND 100),
  chapter_count   INTEGER,
  word_count      INTEGER,
  output_url      TEXT,
  error_message   TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.projects IS
  'ytnovel book generation projects. Each row tracks one YouTube URL → PDF pipeline run.';

CREATE INDEX IF NOT EXISTS projects_user_id_idx ON public.projects (user_id);
CREATE INDEX IF NOT EXISTS projects_status_idx  ON public.projects (status);
CREATE INDEX IF NOT EXISTS projects_created_at_idx ON public.projects (created_at DESC);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.users    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Users can only see and update their own record
CREATE POLICY "users_select_own" ON public.users
  FOR SELECT USING (auth.uid()::text = id);

CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE USING (auth.uid()::text = id);

-- Projects: Users can only access their own projects
CREATE POLICY "projects_select_own" ON public.projects
  FOR SELECT USING (auth.uid()::text = user_id);

CREATE POLICY "projects_insert_own" ON public.projects
  FOR INSERT WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "projects_update_own" ON public.projects
  FOR UPDATE USING (auth.uid()::text = user_id);

CREATE POLICY "projects_delete_own" ON public.projects
  FOR DELETE USING (auth.uid()::text = user_id);

-- ============================================================================
-- FUNCTIONS (called by supabase admin client, bypasses RLS)
-- ============================================================================

-- Safely deduct credits — returns FALSE if insufficient, TRUE on success
CREATE OR REPLACE FUNCTION public.deduct_credits(
  p_user_id TEXT,
  p_amount  INTEGER DEFAULT 1
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_credits INTEGER;
BEGIN
  SELECT credits INTO v_credits FROM public.users WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND OR v_credits < p_amount THEN
    RETURN FALSE;
  END IF;
  UPDATE public.users SET credits = credits - p_amount WHERE id = p_user_id;
  RETURN TRUE;
END;
$$;

-- Add credits (called by Stripe webhook after successful payment)
CREATE OR REPLACE FUNCTION public.add_credits(
  p_user_id TEXT,
  p_amount  INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.users SET credits = credits + p_amount WHERE id = p_user_id;
END;
$$;

-- Auto-update updated_at on projects
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER projects_set_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
