-- ============================================================================
-- CurvdUp Dating App - Initial Database Schema
-- Migration: 00001_initial_schema.sql
-- ============================================================================

-- =========================
-- Extensions
-- =========================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- =========================
-- Enum Types
-- =========================

CREATE TYPE gender_type AS ENUM (
  'male',
  'female',
  'non_binary',
  'other'
);

CREATE TYPE body_type AS ENUM (
  'curvy',
  'plus_size',
  'full_figured',
  'thick',
  'bbw',
  'ssbbw',
  'average',
  'athletic',
  'slim',
  'prefer_not_to_say'
);

CREATE TYPE looking_for_type AS ENUM (
  'relationship',
  'casual',
  'friends',
  'open'
);

CREATE TYPE swipe_action_type AS ENUM (
  'like',
  'pass',
  'super_like'
);

CREATE TYPE liked_content_type AS ENUM (
  'photo',
  'prompt',
  'profile'
);

CREATE TYPE message_type AS ENUM (
  'text',
  'gif',
  'ai_icebreaker'
);

CREATE TYPE report_reason_type AS ENUM (
  'fake',
  'harassment',
  'inappropriate',
  'underage',
  'spam',
  'other'
);

CREATE TYPE report_status_type AS ENUM (
  'pending',
  'reviewed',
  'action_taken',
  'dismissed'
);

-- =========================
-- Tables
-- =========================

-- 1. users
CREATE TABLE users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number    text UNIQUE,
  email           text,
  name            text NOT NULL,
  date_of_birth   date NOT NULL,
  gender          gender_type NOT NULL,
  bio             text DEFAULT '',
  body_type       body_type NOT NULL,
  looking_for     looking_for_type NOT NULL,
  location        geography(Point, 4326),
  city            text,
  is_verified     boolean DEFAULT false,
  is_premium      boolean DEFAULT false,
  premium_expires_at timestamptz,
  last_active_at  timestamptz DEFAULT now(),
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now(),
  is_banned       boolean DEFAULT false
);

-- 2. photos
CREATE TABLE photos (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  storage_path  text NOT NULL,
  position      int NOT NULL,
  is_primary    boolean DEFAULT false,
  created_at    timestamptz DEFAULT now()
);

-- 3. prompts
CREATE TABLE prompts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prompt_question text NOT NULL,
  prompt_answer   text NOT NULL,
  position        int NOT NULL
);

-- 4. swipes
CREATE TABLE swipes (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  swiper_id          uuid NOT NULL REFERENCES users(id),
  swiped_id          uuid NOT NULL REFERENCES users(id),
  action             swipe_action_type NOT NULL,
  liked_content_type liked_content_type,
  liked_content_id   uuid,
  created_at         timestamptz DEFAULT now(),
  UNIQUE (swiper_id, swiped_id)
);

-- 5. matches
CREATE TABLE matches (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user1_id     uuid NOT NULL REFERENCES users(id),
  user2_id     uuid NOT NULL REFERENCES users(id),
  matched_at   timestamptz DEFAULT now(),
  is_active    boolean DEFAULT true,
  unmatched_by uuid REFERENCES users(id),
  unmatched_at timestamptz
);

-- 6. messages
CREATE TABLE messages (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id     uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  sender_id    uuid NOT NULL REFERENCES users(id),
  content      text NOT NULL,
  message_type message_type DEFAULT 'text',
  is_read      boolean DEFAULT false,
  created_at   timestamptz DEFAULT now()
);

-- 7. reports
CREATE TABLE reports (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES users(id),
  reported_id uuid NOT NULL REFERENCES users(id),
  reason      report_reason_type NOT NULL,
  description text,
  status      report_status_type DEFAULT 'pending',
  created_at  timestamptz DEFAULT now()
);

-- 8. blocks
CREATE TABLE blocks (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL REFERENCES users(id),
  blocked_id uuid NOT NULL REFERENCES users(id),
  created_at timestamptz DEFAULT now(),
  UNIQUE (blocker_id, blocked_id)
);

-- =========================
-- Indexes
-- =========================

-- users indexes
CREATE INDEX idx_users_location ON users USING GIST (location);
CREATE INDEX idx_users_last_active_at ON users (last_active_at);
CREATE INDEX idx_users_is_banned ON users (is_banned);
CREATE INDEX idx_users_gender ON users (gender);

-- photos indexes
CREATE INDEX idx_photos_user_id ON photos (user_id);
CREATE UNIQUE INDEX idx_photos_user_id_position ON photos (user_id, position);

-- prompts indexes
CREATE INDEX idx_prompts_user_id ON prompts (user_id);

-- swipes indexes
CREATE INDEX idx_swipes_swiper_id ON swipes (swiper_id);
CREATE INDEX idx_swipes_swiped_id ON swipes (swiped_id);
-- (swiper_id, swiped_id) unique index is already created by the UNIQUE constraint

-- matches indexes
CREATE INDEX idx_matches_user1_id ON matches (user1_id);
CREATE INDEX idx_matches_user2_id ON matches (user2_id);
CREATE INDEX idx_matches_is_active ON matches (is_active);

-- messages indexes
CREATE INDEX idx_messages_match_id ON messages (match_id);
CREATE INDEX idx_messages_created_at ON messages (created_at);
CREATE INDEX idx_messages_match_id_is_read ON messages (match_id, is_read);

-- reports indexes
CREATE INDEX idx_reports_reported_id ON reports (reported_id);
CREATE INDEX idx_reports_status ON reports (status);

-- blocks indexes
CREATE INDEX idx_blocks_blocker_id ON blocks (blocker_id);
CREATE INDEX idx_blocks_blocked_id ON blocks (blocked_id);

-- =========================
-- Functions & Triggers
-- =========================

-- Auto-update updated_at timestamp on the users table
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION handle_updated_at();

-- =========================
-- Row Level Security (RLS)
-- =========================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE swipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocks ENABLE ROW LEVEL SECURITY;

-- -------------------------
-- users policies
-- -------------------------

-- Any authenticated user can read non-banned user profiles
CREATE POLICY "Users can read any non-banned profile"
  ON users
  FOR SELECT
  USING (is_banned = false);

-- Users can update only their own profile
CREATE POLICY "Users can update own profile"
  ON users
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- -------------------------
-- photos policies
-- -------------------------

-- Users can read photos of any non-banned user
CREATE POLICY "Users can read photos of non-banned users"
  ON photos
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = photos.user_id
        AND users.is_banned = false
    )
  );

-- Users can insert their own photos
CREATE POLICY "Users can insert own photos"
  ON photos
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own photos
CREATE POLICY "Users can update own photos"
  ON photos
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own photos
CREATE POLICY "Users can delete own photos"
  ON photos
  FOR DELETE
  USING (auth.uid() = user_id);

-- -------------------------
-- prompts policies
-- -------------------------

-- Users can read prompts of any non-banned user
CREATE POLICY "Users can read prompts of non-banned users"
  ON prompts
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = prompts.user_id
        AND users.is_banned = false
    )
  );

-- Users can insert their own prompts
CREATE POLICY "Users can insert own prompts"
  ON prompts
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own prompts
CREATE POLICY "Users can update own prompts"
  ON prompts
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own prompts
CREATE POLICY "Users can delete own prompts"
  ON prompts
  FOR DELETE
  USING (auth.uid() = user_id);

-- -------------------------
-- swipes policies
-- -------------------------

-- Users can create swipes where they are the swiper
CREATE POLICY "Users can create swipes as swiper"
  ON swipes
  FOR INSERT
  WITH CHECK (auth.uid() = swiper_id);

-- Users can read their own swipes
CREATE POLICY "Users can read own swipes"
  ON swipes
  FOR SELECT
  USING (auth.uid() = swiper_id);

-- -------------------------
-- matches policies
-- -------------------------

-- Users can read matches they are part of
CREATE POLICY "Users can read own matches"
  ON matches
  FOR SELECT
  USING (auth.uid() = user1_id OR auth.uid() = user2_id);

-- Users can update matches they are part of (e.g. unmatch)
CREATE POLICY "Users can update own matches"
  ON matches
  FOR UPDATE
  USING (auth.uid() = user1_id OR auth.uid() = user2_id)
  WITH CHECK (auth.uid() = user1_id OR auth.uid() = user2_id);

-- -------------------------
-- messages policies
-- -------------------------

-- Users can read messages in matches they belong to
CREATE POLICY "Users can read messages in own matches"
  ON messages
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM matches
      WHERE matches.id = messages.match_id
        AND (matches.user1_id = auth.uid() OR matches.user2_id = auth.uid())
    )
  );

-- Users can send messages in matches they belong to
CREATE POLICY "Users can insert messages in own matches"
  ON messages
  FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM matches
      WHERE matches.id = match_id
        AND matches.is_active = true
        AND (matches.user1_id = auth.uid() OR matches.user2_id = auth.uid())
    )
  );

-- Users can update messages they sent (e.g. mark as read by recipient)
CREATE POLICY "Users can update messages in own matches"
  ON messages
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM matches
      WHERE matches.id = messages.match_id
        AND (matches.user1_id = auth.uid() OR matches.user2_id = auth.uid())
    )
  );

-- -------------------------
-- reports policies
-- -------------------------

-- Users can create reports
CREATE POLICY "Users can create reports"
  ON reports
  FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

-- Users can read their own reports
CREATE POLICY "Users can read own reports"
  ON reports
  FOR SELECT
  USING (auth.uid() = reporter_id);

-- -------------------------
-- blocks policies
-- -------------------------

-- Users can create blocks
CREATE POLICY "Users can create blocks"
  ON blocks
  FOR INSERT
  WITH CHECK (auth.uid() = blocker_id);

-- Users can read their own blocks
CREATE POLICY "Users can read own blocks"
  ON blocks
  FOR SELECT
  USING (auth.uid() = blocker_id);

-- Users can delete their own blocks (unblock)
CREATE POLICY "Users can delete own blocks"
  ON blocks
  FOR DELETE
  USING (auth.uid() = blocker_id);

-- =========================
-- Storage Bucket Policy (Comment)
-- =========================

-- NOTE: Supabase Storage bucket policies are managed via the Supabase dashboard
-- or the storage API, not via SQL migrations. For the 'photos' bucket, configure:
--
--   Bucket name: photos
--   Public:      false (private bucket, accessed via signed URLs)
--
--   Upload policy (INSERT):
--     Allow authenticated users to upload to their own folder:
--       bucket_id = 'photos'
--       AND auth.uid()::text = (storage.foldername(name))[1]
--
--   Read policy (SELECT):
--     Allow authenticated users to read any photo:
--       bucket_id = 'photos'
--       AND auth.role() = 'authenticated'
--
--   Delete policy (DELETE):
--     Allow users to delete only their own photos:
--       bucket_id = 'photos'
--       AND auth.uid()::text = (storage.foldername(name))[1]
--
-- Apply these policies in the Supabase dashboard under Storage > Policies,
-- or via supabase/config.toml for local development.
