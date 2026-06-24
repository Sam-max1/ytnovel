-- ============================================================================
-- ytnovel — Development Seed Data
-- Run: supabase db seed
-- WARNING: For local development only. Never run in production.
-- ============================================================================

-- Insert a test user (use the Clerk user ID from your dev account)
INSERT INTO public.users (id, email, credits, created_at)
VALUES (
  'user_dev_test_001',              -- Replace with your actual Clerk user ID
  'dev@ytnovel.test',
  5,                                -- 5 credits for testing
  NOW()
)
ON CONFLICT (id) DO UPDATE SET credits = 5;

-- Insert sample projects in various states
INSERT INTO public.projects (
  id, user_id, source_url, title, status,
  status_message, progress_pct, chapter_count, word_count, output_url
) VALUES
  (
    uuid_generate_v4(),
    'user_dev_test_001',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'Mastering Productivity: A Complete System',
    'completed',
    'Book generation complete!',
    100, 8, 18450,
    'https://example.supabase.co/storage/v1/object/public/ytnovel-manuscripts/test.pdf'
  ),
  (
    uuid_generate_v4(),
    'user_dev_test_001',
    'https://www.youtube.com/watch?v=abc123def45',
    NULL,
    'processing',
    'Drafting chapter 3 of 7...',
    45, 7, NULL,
    NULL
  ),
  (
    uuid_generate_v4(),
    'user_dev_test_001',
    'https://www.youtube.com/watch?v=xyz789abc12',
    NULL,
    'failed',
    'Video has no captions available.',
    10, NULL, NULL,
    NULL
  );
