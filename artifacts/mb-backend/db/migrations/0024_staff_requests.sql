-- Time off with approval, office announcements, and private calendar links. No seeded rows.

-- An approved request writes one staff_blocks row, so the existing scheduling guard does the blocking.
CREATE TABLE IF NOT EXISTS time_off_requests (
  id uuid PRIMARY KEY,
  staff_id uuid NOT NULL REFERENCES staff (id) ON DELETE CASCADE,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'approved', 'declined', 'withdrawn')),
  office_note text NOT NULL DEFAULT '',
  decided_by text NOT NULL DEFAULT '',
  decided_at timestamptz,
  block_id uuid REFERENCES staff_blocks (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on >= starts_on AND ends_on - starts_on <= 366)
);
CREATE INDEX IF NOT EXISTS time_off_requests_staff_idx ON time_off_requests (staff_id, starts_on);
CREATE INDEX IF NOT EXISTS time_off_requests_waiting_idx ON time_off_requests (created_at) WHERE status = 'waiting';

CREATE TABLE IF NOT EXISTS staff_announcements (
  id uuid PRIMARY KEY,
  title text NOT NULL CHECK (btrim(title) <> ''),
  body text NOT NULL DEFAULT '',
  show_until date,
  posted_by text NOT NULL DEFAULT '',
  removed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS staff_announcements_live_idx ON staff_announcements (created_at DESC) WHERE removed_at IS NULL;

-- Only a hash of the link is stored. Making a new link turns the old one off.
CREATE TABLE IF NOT EXISTS calendar_feeds (
  id uuid PRIMARY KEY,
  scope text NOT NULL CHECK (scope IN ('office', 'staff')),
  owner_email text NOT NULL CHECK (owner_email <> ''),
  staff_id uuid REFERENCES staff (id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  last_read_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (scope = 'office' OR staff_id IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS calendar_feeds_live_idx ON calendar_feeds (scope, owner_email) WHERE revoked_at IS NULL;

DO $$
DECLARE t text;
DECLARE r text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'time_off_requests_updated') THEN
    CREATE TRIGGER time_off_requests_updated BEFORE UPDATE ON time_off_requests FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  END IF;
  FOREACH t IN ARRAY ARRAY['time_off_requests', 'staff_announcements', 'calendar_feeds'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I', t, r);
      END IF;
    END LOOP;
  END LOOP;
END $$;
