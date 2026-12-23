-- Call and email log, client birthdays, and reusable document templates. No seeded rows.

ALTER TABLE customers ADD COLUMN IF NOT EXISTS birthday date;

-- Written by a person after a call, text, email, or meeting. Nothing here sends a message.
CREATE TABLE IF NOT EXISTS contact_log (
  id uuid PRIMARY KEY,
  customer_id uuid REFERENCES customers (id) ON DELETE CASCADE,
  lead_id uuid REFERENCES leads (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('call', 'text', 'email', 'meeting', 'other')),
  direction text NOT NULL DEFAULT 'out' CHECK (direction IN ('in', 'out')),
  summary text NOT NULL CHECK (btrim(summary) <> ''),
  happened_at timestamptz NOT NULL DEFAULT now(),
  actor_email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((customer_id IS NULL) <> (lead_id IS NULL))
);
CREATE INDEX IF NOT EXISTS contact_log_customer_idx ON contact_log (customer_id, happened_at DESC) WHERE customer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS contact_log_lead_idx ON contact_log (lead_id, happened_at DESC) WHERE lead_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS document_templates (
  id uuid PRIMARY KEY,
  title text NOT NULL CHECK (btrim(title) <> ''),
  body text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  updated_by text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS document_templates_title_idx ON document_templates (lower(title));

DO $$
DECLARE t text;
DECLARE r text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'document_templates_updated') THEN
    CREATE TRIGGER document_templates_updated BEFORE UPDATE ON document_templates FOR EACH ROW EXECUTE FUNCTION set_updated_at();
  END IF;
  FOREACH t IN ARRAY ARRAY['contact_log', 'document_templates'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I', t, r);
      END IF;
    END LOOP;
  END LOOP;
END $$;
