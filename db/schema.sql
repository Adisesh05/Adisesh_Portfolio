-- Tables used by the booking calendar and the contact form.
-- Mirrors lib/db/schema.ts. Safe to run more than once.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  topic text NOT NULL,
  notes text,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'confirmed',
  source text NOT NULL DEFAULT 'chatbot',
  cancel_token text NOT NULL DEFAULT encode(gen_random_bytes(24), 'hex'),
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Upgrades a table created by an older version of this file.
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancel_token text NOT NULL DEFAULT encode(gen_random_bytes(24), 'hex');
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'chatbot';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS meet_url text;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS gcal_event_id text;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS reminded_at timestamptz;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS lang text;
DO $$ DECLARE r record; BEGIN
  FOR r IN SELECT indexname FROM pg_indexes WHERE tablename = 'bookings' AND indexdef LIKE '%UNIQUE%(start_at)%' AND indexdef NOT LIKE '%WHERE%' LOOP
    EXECUTE 'DROP INDEX ' || quote_ident(r.indexname);
  END LOOP;
END $$;
-- Only confirmed bookings hold a time, so a cancelled slot can be booked again.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_start_confirmed_idx ON bookings (start_at) WHERE status = 'confirmed';
CREATE UNIQUE INDEX IF NOT EXISTS bookings_cancel_token_idx ON bookings (cancel_token);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Small key/value store (holds the Google sign-in token so renewing it needs no redeploy).
CREATE TABLE IF NOT EXISTS app_state (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Shared request counters for rate limiting. Serverless instances do not share memory, so the
-- counters live here. The key holds a hash, never a raw IP address.
CREATE TABLE IF NOT EXISTS rate_limits (
  key text PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT now(),
  hits integer NOT NULL DEFAULT 0
);

-- Cached machine translations of page text, shared by all visitors so each sentence is translated once.
CREATE TABLE IF NOT EXISTS translations (
  hash text PRIMARY KEY,
  lang text NOT NULL,
  source text NOT NULL,
  result text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
