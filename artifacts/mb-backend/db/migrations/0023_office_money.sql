-- Money book, mileage, timesheets, and staff pay. No seeded amounts, rates, or people.
-- Costs that belong to one event stay in event_costs. office_expenses is only for running the business.

CREATE TABLE IF NOT EXISTS office_expenses (
  id uuid PRIMARY KEY,
  spent_on date NOT NULL,
  label text NOT NULL CHECK (btrim(label) <> ''),
  payee text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'other' CHECK (category IN (
    'advertising', 'equipment', 'fuel', 'insurance', 'music', 'office', 'phone', 'rent', 'repairs', 'software', 'taxes', 'travel', 'other'
  )),
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  method text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  receipt_file_id uuid REFERENCES stored_files (id) ON DELETE SET NULL,
  created_by uuid REFERENCES users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS office_expenses_day_idx ON office_expenses (spent_on);

-- Money that did not come from a booked event. Event payments stay in payments.
CREATE TABLE IF NOT EXISTS other_income (
  id uuid PRIMARY KEY,
  received_on date NOT NULL,
  label text NOT NULL CHECK (btrim(label) <> ''),
  payer text NOT NULL DEFAULT '',
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  method text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_by uuid REFERENCES users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS other_income_day_idx ON other_income (received_on);

-- miles_tenths: 12.5 miles is 125. rate_mills: tenths of a cent per mile, entered by the office, blank when unknown.
CREATE TABLE IF NOT EXISTS mileage_trips (
  id uuid PRIMARY KEY,
  driven_on date NOT NULL,
  driver text NOT NULL DEFAULT '',
  from_place text NOT NULL DEFAULT '',
  to_place text NOT NULL DEFAULT '',
  purpose text NOT NULL DEFAULT '',
  miles_tenths integer NOT NULL CHECK (miles_tenths > 0 AND miles_tenths <= 100000),
  rate_mills integer CHECK (rate_mills IS NULL OR (rate_mills >= 0 AND rate_mills <= 10000)),
  event_id uuid REFERENCES events (id) ON DELETE SET NULL,
  created_by uuid REFERENCES users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mileage_trips_day_idx ON mileage_trips (driven_on);

-- Timesheets. Staff send hours, the office approves them with an hourly rate.
CREATE TABLE IF NOT EXISTS work_hours (
  id uuid PRIMARY KEY,
  staff_id uuid NOT NULL REFERENCES staff (id) ON DELETE CASCADE,
  event_id uuid REFERENCES events (id) ON DELETE SET NULL,
  worked_on date NOT NULL,
  minutes integer NOT NULL CHECK (minutes > 0 AND minutes <= 1440),
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'approved', 'declined')),
  rate_cents integer CHECK (rate_cents IS NULL OR rate_cents >= 0),
  pay_cents integer CHECK (pay_cents IS NULL OR pay_cents >= 0),
  decided_by text NOT NULL DEFAULT '',
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'approved' OR (rate_cents IS NOT NULL AND pay_cents IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS work_hours_staff_idx ON work_hours (staff_id, worked_on);
CREATE INDEX IF NOT EXISTS work_hours_waiting_idx ON work_hours (created_at) WHERE status = 'waiting';

-- A record that staff were paid. Nothing here moves money. A mistake is voided, never deleted.
CREATE TABLE IF NOT EXISTS staff_payments (
  id uuid PRIMARY KEY,
  staff_id uuid REFERENCES staff (id) ON DELETE SET NULL,
  staff_name text NOT NULL,
  paid_on date NOT NULL,
  method text NOT NULL DEFAULT '',
  reference text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  total_cents integer NOT NULL CHECK (total_cents >= 0),
  recorded_by text NOT NULL DEFAULT '',
  voided_at timestamptz,
  voided_by text NOT NULL DEFAULT '',
  void_reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS staff_payments_day_idx ON staff_payments (paid_on);
CREATE INDEX IF NOT EXISTS staff_payments_staff_idx ON staff_payments (staff_id, paid_on);

CREATE TABLE IF NOT EXISTS staff_payment_lines (
  id uuid PRIMARY KEY,
  payment_id uuid NOT NULL REFERENCES staff_payments (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('event', 'hours', 'extra')),
  assignment_id uuid REFERENCES assignments (id) ON DELETE SET NULL,
  work_hours_id uuid REFERENCES work_hours (id) ON DELETE SET NULL,
  label text NOT NULL DEFAULT '',
  worked_on date,
  amount_cents integer NOT NULL,
  voided boolean NOT NULL DEFAULT false,
  CHECK (kind = 'extra' OR amount_cents >= 0)
);
CREATE INDEX IF NOT EXISTS staff_payment_lines_payment_idx ON staff_payment_lines (payment_id);
-- The same event or the same hours can be paid once.
CREATE UNIQUE INDEX IF NOT EXISTS staff_payment_lines_assignment_once ON staff_payment_lines (assignment_id) WHERE assignment_id IS NOT NULL AND NOT voided;
CREATE UNIQUE INDEX IF NOT EXISTS staff_payment_lines_hours_once ON staff_payment_lines (work_hours_id) WHERE work_hours_id IS NOT NULL AND NOT voided;

-- Off keeps the current rule: rates and payouts stay in the office.
ALTER TABLE business_settings ADD COLUMN IF NOT EXISTS staff_see_own_pay boolean NOT NULL DEFAULT false;

ALTER TABLE stored_files DROP CONSTRAINT IF EXISTS stored_files_kind_check;
ALTER TABLE stored_files ADD CONSTRAINT stored_files_kind_check
  CHECK (kind IN ('contract', 'event_media', 'venue_photo', 'vendor_photo', 'guest_media', 'expense_receipt'));

DO $$
DECLARE t text;
DECLARE r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['office_expenses', 'other_income', 'mileage_trips', 'work_hours', 'staff_payments'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = t || '_updated') THEN
      EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t || '_updated', t);
    END IF;
  END LOOP;
  FOREACH t IN ARRAY ARRAY['office_expenses', 'other_income', 'mileage_trips', 'work_hours', 'staff_payments', 'staff_payment_lines'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I', t, r);
      END IF;
    END LOOP;
  END LOOP;
END $$;
