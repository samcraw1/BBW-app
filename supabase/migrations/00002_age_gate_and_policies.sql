-- ============================================================================
-- CurvdUp Dating App - Age gate + extra RLS policies
-- Migration: 00002_age_gate_and_policies.sql
-- ============================================================================

-- =========================
-- 18+ enforcement at DB layer
-- =========================

ALTER TABLE users
  ADD CONSTRAINT users_must_be_adult
  CHECK (date_of_birth <= (current_date - interval '18 years'));

-- =========================
-- Service-role / admin policies for moderation
-- =========================

-- Service role bypasses RLS, but explicit policies make admin tooling that
-- proxies through PostgREST with the service role keep working even if RLS
-- is later forced. They also document intent.

CREATE POLICY "Service role can read all reports"
  ON reports
  FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "Service role can update reports"
  ON reports
  FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can read all blocks"
  ON blocks
  FOR SELECT
  TO service_role
  USING (true);

-- =========================
-- Reciprocal block enforcement
-- =========================

-- Hide profiles, photos, prompts, and matches when either side has blocked
-- the other. RLS policies are additive; we ADD restrictive checks via
-- replacing the existing SELECT policies.

DROP POLICY IF EXISTS "Users can read any non-banned profile" ON users;
CREATE POLICY "Users can read non-banned, non-blocked profiles"
  ON users
  FOR SELECT
  USING (
    is_banned = false
    AND NOT EXISTS (
      SELECT 1 FROM blocks
      WHERE (blocks.blocker_id = auth.uid() AND blocks.blocked_id = users.id)
         OR (blocks.blocker_id = users.id AND blocks.blocked_id = auth.uid())
    )
  );

-- =========================
-- Photos primary-uniqueness
-- =========================

-- A user should have at most one primary photo.
CREATE UNIQUE INDEX idx_photos_user_id_primary
  ON photos (user_id)
  WHERE is_primary = true;

-- =========================
-- Push notifications
-- =========================

ALTER TABLE users
  ADD COLUMN push_token text;
