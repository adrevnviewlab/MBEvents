import { audit } from "@/lib/audit";
import { can, type Role } from "@/lib/authz";
import { phoneKey } from "@/lib/crm";
import { dollarsText, parseCsv, toCsv, type CsvCell } from "@/lib/csv";
import { AppError } from "@/lib/errors";
import { assertOffice, clip, database, isDay, officeToday, type OfficeActor } from "@/lib/office-input";
import { cleanEmail } from "@/lib/records";
import { reviewDesk } from "@/lib/reviews";

// Moves the office's records in and out as spreadsheets. Import only ever adds rows:
// anything already here is skipped and never overwritten.

// ---------- Import ----------

export const importKinds = ["clients", "venues", "vendors"] as const;
export type ImportKind = (typeof importKinds)[number];

const importPermission: Record<ImportKind, string> = { clients: "customers.write", venues: "venues.write", vendors: "vendors.write" };

type Field = "name" | "first" | "last" | "email" | "phone" | "birthday" | "area" | "address" | "address2" | "city" | "state" | "zip" | "capacity" | "notes" | "category" | "contact";

// Column names seen in other planners, contact lists, and hand-made sheets. Compared as lowercase letters only.
const headings: Record<Field, string[]> = {
  name: ["name", "fullname", "clientname", "client", "customer", "customername", "venue", "venuename", "vendor", "vendorname", "company", "companyname", "organization", "business", "businessname"],
  first: ["firstname", "first", "givenname"],
  last: ["lastname", "last", "surname", "familyname"],
  email: ["email", "emailaddress", "primaryemail", "clientemail", "mail"],
  phone: ["cellphone", "cell", "mobile", "mobilephone", "phone", "phonenumber", "primaryphone", "homephone", "workphone", "telephone", "tel"],
  birthday: ["birthday", "birthdate", "dateofbirth", "dob"],
  area: ["area", "region", "town", "county"],
  address: ["address", "streetaddress", "street", "address1", "addressline1", "venueaddress"],
  address2: ["address2", "addressline2", "suite", "unit"],
  city: ["city"],
  state: ["state", "province"],
  zip: ["zip", "zipcode", "postalcode", "postcode"],
  capacity: ["capacity", "maxguests", "maxcapacity", "guestcapacity"],
  notes: ["notes", "note", "comments", "venuenotes", "details"],
  category: ["category", "type", "vendortype", "service"],
  contact: ["contact", "contactname", "contactperson", "venuecontact", "primarycontact"],
};

const fieldsFor: Record<ImportKind, Field[]> = {
  clients: ["name", "first", "last", "email", "phone", "birthday"],
  venues: ["name", "area", "address", "address2", "city", "state", "zip", "capacity", "contact", "email", "phone", "notes"],
  vendors: ["name", "category", "contact", "first", "last", "email", "phone", "area", "city", "notes"],
};

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
const looksLikeEmail = (value: string) => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(value);

type Ready = Record<string, string | null> & { id: string; name: string };
type Verdict = "add" | "skip" | "problem";
export type ImportLine = { line: number; name: string; detail: string; verdict: Verdict; note: string };
export type ImportPlan = {
  kind: ImportKind;
  columns: { heading: string; usedAs: string | null }[];
  counts: { add: number; skip: number; problem: number };
  /** The first rows of each kind. The counts cover the whole file. */
  lines: ImportLine[];
};

function matchColumns(kind: ImportKind, header: string[]) {
  // Every matching column is kept in the order of the list above, so a blank cell phone falls back to the home phone.
  const found = new Map<Field, number[]>();
  const used = new Map<number, Field>();
  for (const field of fieldsFor[kind]) {
    const spots = headings[field].flatMap((alias) => header.flatMap((heading, index) => (plain(heading) === alias && !used.has(index) ? [index] : [])));
    for (const index of spots) used.set(index, field);
    if (spots.length) found.set(field, spots);
  }
  return { found, columns: header.map((heading, index) => ({ heading: heading || `Column ${index + 1}`, usedAs: used.get(index) ?? null })) };
}

/** 2027-06-05 or 6/5/2027. Two-digit years could be either century, so they are not guessed. */
export function birthdayFrom(text: string, today: string) {
  const american = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
  const day = american ? `${american[3]}-${american[1].padStart(2, "0")}-${american[2].padStart(2, "0")}` : text.slice(0, 10);
  return isDay(day) && day <= today ? day : null;
}

type Existing = { name: string; email: string; phone: string };

async function existingRows(kind: ImportKind) {
  const sql = {
    clients: "SELECT name, email, phone FROM customers",
    venues: "SELECT name, '' AS email, '' AS phone FROM venues",
    vendors: "SELECT name, '' AS email, '' AS phone FROM vendors",
  }[kind];
  return (await database().prepare(sql).all<Existing>()).results;
}

/** Keys that mean "the same record". Two people can share a name, so a name alone only counts when there is nothing else to go on. */
function sameKeys(kind: ImportKind, row: Existing) {
  const name = row.name.trim().toLowerCase();
  if (kind !== "clients") return [`name:${name}`];
  const email = cleanEmail(row.email);
  const phone = phoneKey(row.phone || "");
  return [...(email ? [`email:${email}`] : []), ...(phone ? [`phone:${phone}:${name}`] : []), ...(!email && !phone ? [`name:${name}`] : [])];
}

async function planImport(role: Role, kind: ImportKind, csv: string) {
  assertOffice(role, importPermission[kind]);
  const { header, rows } = parseCsv(csv);
  const { found, columns } = matchColumns(kind, header);
  if (!found.has("name") && !(kind === "clients" && (found.has("first") || found.has("last")))) {
    throw new AppError(kind === "clients" ? "Add a column called Name, or First Name and Last Name." : "Add a column called Name.", 400);
  }
  const today = await officeToday();
  const taken = new Set((await existingRows(kind)).flatMap((row) => sameKeys(kind, row)));
  const inFile = new Set<string>();
  const ready: Ready[] = [];
  const lines: ImportLine[] = [];

  rows.forEach((cells, index) => {
    const get = (field: Field, max = 200) => clip((found.get(field) ?? []).map((spot) => cells[spot] ?? "").find(Boolean), max);
    const person = [get("first"), get("last")].filter(Boolean).join(" ");
    const name = clip(get("name") || (kind === "clients" ? person : ""), 200);
    const email = get("email").toLowerCase();
    const phone = get("phone", 40);
    const line = (verdict: Verdict, note: string) => lines.push({ line: index + 2, name: name || "(no name)", detail: [email, phone, get("city") || get("area")].filter(Boolean).join(" · "), verdict, note });

    if (!name) return line("problem", "There is no name.");
    if (email && !looksLikeEmail(email)) return line("problem", "The email address does not look right.");
    const keys = sameKeys(kind, { name, email, phone });
    if (keys.some((key) => taken.has(key))) return line("skip", "Already here.");
    if (keys.some((key) => inFile.has(key))) return line("skip", "Twice in this file.");
    keys.forEach((key) => inFile.add(key));

    const id = crypto.randomUUID();
    if (kind === "clients") {
      const written = get("birthday", 40);
      const birthday = written ? birthdayFrom(written, today) : null;
      ready.push({ id, name, email, phone, phone_key: phoneKey(phone), birthday });
      return line("add", written && !birthday ? `The birthday "${written}" could not be read, so it is left out.` : "");
    }
    if (kind === "venues") {
      const cityLine = [get("city"), [get("state"), get("zip")].filter(Boolean).join(" ")].filter(Boolean).join(", ");
      const contact = [get("contact"), phone, email].filter(Boolean).join(" · ");
      ready.push({
        id, name,
        area: clip(get("area") || get("city"), 120),
        address: clip([get("address"), get("address2"), cityLine].filter(Boolean).join(", "), 300),
        capacity: get("capacity", 80),
        notes: clip([contact && `Contact: ${contact}`, get("notes", 3500)].filter(Boolean).join("\n"), 4000),
      });
      return line("add", "");
    }
    ready.push({ id, name, category: get("category", 80), contact_name: get("contact") || person, email, phone, area: clip(get("area") || get("city"), 120), notes: get("notes", 4000) });
    return line("add", "");
  });

  return { columns, ready, lines };
}

const PREVIEW_LINES = 50;

function planView(kind: ImportKind, plan: Awaited<ReturnType<typeof planImport>>): ImportPlan {
  const pick = (verdict: Verdict) => plan.lines.filter((line) => line.verdict === verdict);
  const groups = [pick("problem"), pick("skip"), pick("add")];
  return {
    kind,
    columns: plan.columns,
    counts: { problem: groups[0].length, skip: groups[1].length, add: groups[2].length },
    lines: groups.flatMap((group) => group.slice(0, PREVIEW_LINES)),
  };
}

export async function previewImport(actor: OfficeActor, kind: ImportKind, csv: string) {
  return planView(kind, await planImport(actor.role, kind, csv));
}

// Each insert checks again inside the transaction, so two people importing the same file at once add it once.
const insertSql: Record<ImportKind, string> = {
  clients: `INSERT INTO customers (id, name, email, phone, birthday)
    SELECT r.id, r.name, r.email, r.phone, r.birthday
    FROM jsonb_to_recordset(?::jsonb) AS r(id uuid, name text, email text, phone text, phone_key text, birthday date)
    WHERE NOT EXISTS (
      SELECT 1 FROM customers c WHERE
        (r.email <> '' AND c.email = r.email)
        OR (lower(btrim(c.name)) = lower(r.name) AND (
          (r.phone_key <> '' AND right(regexp_replace(c.phone, '[^0-9]', '', 'g'), 10) = r.phone_key)
          OR (r.phone_key = '' AND r.email = '' AND c.phone = '' AND c.email = '')
        ))
    )
    ON CONFLICT (email) WHERE email <> '' DO NOTHING RETURNING id`,
  venues: `INSERT INTO venues (id, name, area, address, capacity, notes)
    SELECT r.id, r.name, r.area, r.address, r.capacity, r.notes
    FROM jsonb_to_recordset(?::jsonb) AS r(id uuid, name text, area text, address text, capacity text, notes text)
    WHERE NOT EXISTS (SELECT 1 FROM venues v WHERE lower(btrim(v.name)) = lower(r.name)) RETURNING id`,
  vendors: `INSERT INTO vendors (id, name, category, contact_name, email, phone, area, notes)
    SELECT r.id, r.name, r.category, r.contact_name, r.email, r.phone, r.area, r.notes
    FROM jsonb_to_recordset(?::jsonb) AS r(id uuid, name text, category text, contact_name text, email text, phone text, area text, notes text)
    WHERE NOT EXISTS (SELECT 1 FROM vendors v WHERE lower(btrim(v.name)) = lower(r.name)) RETURNING id`,
};

export async function runImport(actor: OfficeActor, kind: ImportKind, csv: string) {
  const plan = await planImport(actor.role, kind, csv);
  let added = 0;
  if (plan.ready.length) {
    const db = database();
    const [, inserted] = await db.batch([
      db.prepare("SELECT pg_advisory_xact_lock(hashtext(?))::text AS locked").bind(`office-import:${kind}`),
      db.prepare(insertSql[kind]).bind(JSON.stringify(plan.ready)),
    ]);
    added = inserted.results.length;
  }
  const view = planView(kind, plan);
  const result = { added, skipped: view.counts.skip + (plan.ready.length - added), problems: view.counts.problem };
  await audit({ actorEmail: actor.email, userId: actor.userId, ip: actor.ip, action: "records_imported", entity: kind, subjectId: "import", after: result });
  return { ...result, plan: view };
}

// ---------- Export ----------

type Sheet = { label: string; permission: string; header: string[]; rows: (role: Role) => Promise<CsvCell[][]> };

const table = (sql: string, map: (row: Record<string, string | number | boolean | null>) => CsvCell[] = Object.values) =>
  async () => (await database().prepare(sql).all<Record<string, string | number | boolean | null>>()).results.map(map);

const cents = (value: unknown) => dollarsText(value === null ? null : Number(value));
const yes = (value: unknown) => (value ? "Yes" : "No");

export const exportSheets = {
  clients: {
    label: "Clients", permission: "customers.read", header: ["Name", "Email", "Phone", "Birthday", "Events", "Marketing emails", "Added"],
    rows: table(
      `SELECT c.name, c.email, c.phone, c.birthday::text AS birthday, (SELECT count(*)::int FROM events e WHERE e.customer_id = c.id) AS events,
              CASE c.marketing_opt_in WHEN true THEN 'Yes' WHEN false THEN 'No' ELSE 'Not asked' END AS marketing, c.created_at::date::text AS added
       FROM customers c ORDER BY lower(c.name), c.id`),
  },
  leads: {
    label: "Leads", permission: "leads.read", header: ["Name", "Email", "Phone", "Stage", "Source", "Event type", "Event date", "Guests", "Location", "Received"],
    rows: table(
      `SELECT l.name, l.email, l.phone, s.label, l.source, l.event_type, l.event_date::text AS event_date, l.guest_count, l.location, l.created_at::date::text AS received
       FROM leads l LEFT JOIN lead_stages s ON s.key = l.stage WHERE l.merged_into_id IS NULL ORDER BY l.created_at DESC, l.id`),
  },
  events: {
    label: "Events", permission: "events.read", header: ["Event", "Type", "Date", "Start", "End", "Guests", "Location", "Status", "Booking", "Client", "Client email", "Client phone"],
    rows: table(
      `SELECT e.name, e.event_type, e.event_date::text AS event_date, e.start_time, e.end_time, e.guest_count, coalesce(nullif(e.location, ''), v.name, '') AS place, e.status,
              coalesce(b.status, '') AS booking, coalesce(c.name, '') AS client, coalesce(c.email, '') AS client_email, coalesce(c.phone, '') AS client_phone
       FROM events e LEFT JOIN customers c ON c.id = e.customer_id LEFT JOIN venues v ON v.id = e.venue_id LEFT JOIN bookings b ON b.event_id = e.id
       ORDER BY e.event_date DESC NULLS LAST, e.id`),
  },
  venues: {
    label: "Venues", permission: "venues.read", header: ["Name", "Area", "Address", "Capacity", "Notes", "Active"],
    rows: table("SELECT name, area, address, capacity, notes, active FROM venues ORDER BY lower(name), id", (row) => [row.name, row.area, row.address, row.capacity, row.notes, yes(row.active)]),
  },
  vendors: {
    label: "Vendors", permission: "vendors.read", header: ["Name", "Category", "Contact", "Email", "Phone", "Area", "Notes", "Preferred", "Active"],
    rows: table("SELECT name, category, contact_name, email, phone, area, notes, preferred, active FROM vendors ORDER BY lower(name), id",
      (row) => [row.name, row.category, row.contact_name, row.email, row.phone, row.area, row.notes, yes(row.preferred), yes(row.active)]),
  },
  payments: {
    label: "Payments", permission: "payments.read", header: ["Event", "Event date", "Client", "Payment", "Amount", "Due", "Status", "Method", "Paid on"],
    rows: table(
      `SELECT e.name, e.event_date::text AS event_date, coalesce(c.name, '') AS client, p.label, p.amount_cents, p.due_on::text AS due_on, p.status, p.method, p.paid_at::date::text AS paid_on
       FROM payments p JOIN events e ON e.id = p.event_id LEFT JOIN customers c ON c.id = e.customer_id ORDER BY p.due_on DESC NULLS LAST, p.id`,
      (row) => [row.name, row.event_date, row.client, row.label, cents(row.amount_cents), row.due_on, row.status, row.method, row.paid_on]),
  },
  staff: {
    label: "Staff", permission: "staff.read", header: ["Name", "Job", "Email", "Phone", "Active"],
    rows: table("SELECT name, job_title, email, phone, active FROM staff ORDER BY lower(name), id", (row) => [row.name, row.job_title, row.email, row.phone, yes(row.active)]),
  },
  reviews: {
    label: "Client reviews", permission: "events.read", header: ["Event", "Event date", "Sent", "Average", "Would recommend", "Scores", "Comments"],
    rows: async (role) => (await reviewDesk(role)).reviews.map((item) => [
      item.eventName, item.eventDate, item.submittedAt?.slice(0, 10), item.average, yes(item.recommend), item.ratings.map((rating) => `${rating.area}: ${rating.score}`).join(", "), item.comments,
    ]),
  },
} satisfies Record<string, Sheet>;
export type ExportKind = keyof typeof exportSheets;

export const isExportKind = (value: string): value is ExportKind => Object.hasOwn(exportSheets, value);

export async function exportCsv(actor: OfficeActor, kind: ExportKind) {
  const sheet: Sheet = exportSheets[kind];
  assertOffice(actor.role, sheet.permission);
  const rows = await sheet.rows(actor.role);
  await audit({ actorEmail: actor.email, userId: actor.userId, ip: actor.ip, action: "records_exported", entity: kind, subjectId: "export", after: { rows: rows.length } });
  return { filename: `mb-events-${kind}-${await officeToday()}.csv`, body: toCsv(sheet.header, rows) };
}

export function dataDesk(role: Role) {
  assertOffice(role, "customers.read");
  return {
    imports: importKinds.filter((kind) => can(role, importPermission[kind])),
    exports: Object.entries(exportSheets).filter(([, sheet]) => can(role, sheet.permission)).map(([kind, sheet]) => ({ kind, label: sheet.label })),
  };
}
