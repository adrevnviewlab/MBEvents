import { audit } from "@/lib/audit";
import { can, type Role } from "@/lib/authz";
import { businessTimezoneOrDefault } from "@/lib/business-settings";
import { dollarsText, toCsv } from "@/lib/csv";
import { AppError } from "@/lib/errors";
import { readStoredFile, saveEventFile } from "@/lib/files";
import { assertOffice, clip, database, officeToday, periodOrYear, requireCents, requireDay, requireId, type OfficeActor } from "@/lib/office-input";

// Money in and out for a period, counted on the day it moved. Client payments, event costs, and staff
// pay are read from their own tables; this file only writes business expenses, other income, and trips.

export const expenseCategories = [
  "advertising", "equipment", "fuel", "insurance", "music", "office", "phone", "rent", "repairs", "software", "taxes", "travel", "other",
] as const;
export type OfficeExpenseCategory = (typeof expenseCategories)[number];

// The page shows the newest rows of a period. Downloads carry every row.
export const MONEY_PAGE_ROWS = 500;
const ALL_ROWS = 1_000_000;

export type MoneyBook = {
  from: string;
  to: string;
  today: string;
  canWrite: boolean;
  totals: {
    clientPaymentsCents: number;
    refundsCents: number;
    otherIncomeCents: number;
    inCents: number;
    officeExpensesCents: number;
    eventCostsCents: number;
    staffPayCents: number;
    outCents: number;
    leftCents: number;
  };
  mileage: { trips: number; miles: number; valueCents: number; tripsWithoutRate: number };
  months: { month: string; inCents: number; outCents: number }[];
  categories: { category: string; cents: number }[];
  expenses: { id: string; spentOn: string; label: string; payee: string; category: string; amountCents: number; method: string; notes: string; hasReceipt: boolean }[];
  income: { id: string; receivedOn: string; label: string; payer: string; amountCents: number; method: string; notes: string }[];
  trips: { id: string; drivenOn: string; driver: string; fromPlace: string; toPlace: string; purpose: string; miles: number; rateMills: number | null; valueCents: number | null; eventId: string | null; eventName: string }[];
  lastRateMills: number | null;
  events: { id: string; label: string }[];
};

export function tripValueCents(milesTenths: number, rateMills: number | null) {
  return rateMills === null ? null : Math.round((milesTenths * rateMills) / 100);
}

type MonthRow = { month: string; cents: number | string };

export async function moneyBook(role: Role, range: { from?: string | null; to?: string | null } = {}): Promise<MoneyBook> {
  assertOffice(role, "payments.read");
  const { from, to } = await periodOrYear(range.from, range.to);
  const zone = await businessTimezoneOrDefault();
  const db = database();
  const monthly = (sql: string, ...before: unknown[]) => db.prepare(sql).bind(...before, from, to).all<MonthRow>().then((result) => result.results);

  const [payments, refunds, otherIn, office, eventCosts, staffPay, categories, expenses, income, trips, lastRate, events] = await Promise.all([
    monthly(
      `SELECT to_char(day, 'YYYY-MM') AS month, sum(amount_cents) AS cents FROM (
         SELECT (coalesce(paid_at, updated_at) AT TIME ZONE ?)::date AS day, amount_cents FROM payments WHERE status = 'paid'
       ) t WHERE day BETWEEN ?::date AND ?::date GROUP BY 1`, zone),
    // A cancellation credit lowers what a client owes. Only a refund is money going back.
    monthly(
      `SELECT to_char(day, 'YYYY-MM') AS month, sum(amount_cents) AS cents FROM (
         SELECT (created_at AT TIME ZONE ?)::date AS day, amount_cents FROM payment_adjustments WHERE kind = 'refund'
       ) t WHERE day BETWEEN ?::date AND ?::date GROUP BY 1`, zone),
    monthly("SELECT to_char(received_on, 'YYYY-MM') AS month, sum(amount_cents) AS cents FROM other_income WHERE received_on BETWEEN ?::date AND ?::date GROUP BY 1"),
    monthly("SELECT to_char(spent_on, 'YYYY-MM') AS month, sum(amount_cents) AS cents FROM office_expenses WHERE spent_on BETWEEN ?::date AND ?::date GROUP BY 1"),
    // Copied staff payouts are left out: staff pay is counted once, when it is recorded as paid.
    monthly(
      `SELECT to_char(day, 'YYYY-MM') AS month, sum(amount_cents) AS cents FROM (
         SELECT coalesce(e.event_date, (c.created_at AT TIME ZONE ?)::date) AS day, c.amount_cents
         FROM event_costs c JOIN events e ON e.id = c.event_id WHERE c.source_kind <> 'staff_payout'
       ) t WHERE day BETWEEN ?::date AND ?::date GROUP BY 1`, zone),
    monthly("SELECT to_char(paid_on, 'YYYY-MM') AS month, sum(total_cents) AS cents FROM staff_payments WHERE voided_at IS NULL AND paid_on BETWEEN ?::date AND ?::date GROUP BY 1"),
    db.prepare("SELECT category, sum(amount_cents) AS cents FROM office_expenses WHERE spent_on BETWEEN ?::date AND ?::date GROUP BY category ORDER BY sum(amount_cents) DESC, category")
      .bind(from, to).all<{ category: string; cents: number | string }>(),
    expenseRows(from, to, MONEY_PAGE_ROWS),
    incomeRows(from, to, MONEY_PAGE_ROWS),
    tripRows(from, to, MONEY_PAGE_ROWS),
    db.prepare("SELECT rate_mills FROM mileage_trips WHERE rate_mills IS NOT NULL ORDER BY created_at DESC LIMIT 1").first<{ rate_mills: number }>(),
    db.prepare(
      `SELECT id, name, event_date::text AS event_date FROM events
       WHERE status <> 'cancelled' AND event_date BETWEEN CURRENT_DATE - 120 AND CURRENT_DATE + 120
       ORDER BY event_date DESC LIMIT 200`,
    ).all<{ id: string; name: string; event_date: string }>(),
  ]);

  const sum = (rows: MonthRow[]) => rows.reduce((total, row) => total + Number(row.cents), 0);
  const months = new Map<string, { inCents: number; outCents: number }>();
  const add = (rows: MonthRow[], side: "inCents" | "outCents", sign = 1) => {
    for (const row of rows) {
      const entry = months.get(row.month) ?? { inCents: 0, outCents: 0 };
      entry[side] += sign * Number(row.cents);
      months.set(row.month, entry);
    }
  };
  add(payments, "inCents");
  add(refunds, "inCents", -1);
  add(otherIn, "inCents");
  add(office, "outCents");
  add(eventCosts, "outCents");
  add(staffPay, "outCents");

  const inCents = sum(payments) - sum(refunds) + sum(otherIn);
  const outCents = sum(office) + sum(eventCosts) + sum(staffPay);
  const mileage = await db.prepare(
    `SELECT count(*)::int AS trips, coalesce(sum(miles_tenths), 0) AS tenths,
            coalesce(sum(round(miles_tenths::numeric * rate_mills / 100)), 0) AS value_cents,
            count(*) FILTER (WHERE rate_mills IS NULL)::int AS without_rate
     FROM mileage_trips WHERE driven_on BETWEEN ?::date AND ?::date`,
  ).bind(from, to).first<{ trips: number; tenths: number | string; value_cents: number | string; without_rate: number }>();

  return {
    from,
    to,
    today: await officeToday(),
    canWrite: can(role, "payments.write"),
    totals: {
      clientPaymentsCents: sum(payments),
      refundsCents: sum(refunds),
      otherIncomeCents: sum(otherIn),
      inCents,
      officeExpensesCents: sum(office),
      eventCostsCents: sum(eventCosts),
      staffPayCents: sum(staffPay),
      outCents,
      leftCents: inCents - outCents,
    },
    mileage: {
      trips: Number(mileage?.trips ?? 0),
      miles: Number(mileage?.tenths ?? 0) / 10,
      valueCents: Number(mileage?.value_cents ?? 0),
      tripsWithoutRate: Number(mileage?.without_rate ?? 0),
    },
    months: [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, value]) => ({ month, ...value })),
    categories: categories.results.map((row) => ({ category: row.category, cents: Number(row.cents) })),
    expenses,
    income,
    trips,
    lastRateMills: lastRate?.rate_mills ?? null,
    events: events.results.map((row) => ({ id: row.id, label: `${row.event_date} · ${row.name || "Event"}` })),
  };
}

async function expenseRows(from: string, to: string, limit: number): Promise<MoneyBook["expenses"]> {
  const rows = await database().prepare(
    `SELECT id, spent_on::text AS spent_on, label, payee, category, amount_cents, method, notes, receipt_file_id IS NOT NULL AS has_receipt
     FROM office_expenses WHERE spent_on BETWEEN ?::date AND ?::date ORDER BY spent_on DESC, created_at DESC LIMIT ?::int`,
  ).bind(from, to, limit).all<{ id: string; spent_on: string; label: string; payee: string; category: string; amount_cents: number; method: string; notes: string; has_receipt: boolean }>();
  return rows.results.map((row) => ({
    id: row.id, spentOn: row.spent_on, label: row.label, payee: row.payee, category: row.category,
    amountCents: Number(row.amount_cents), method: row.method, notes: row.notes, hasReceipt: Boolean(row.has_receipt),
  }));
}

async function incomeRows(from: string, to: string, limit: number): Promise<MoneyBook["income"]> {
  const rows = await database().prepare(
    `SELECT id, received_on::text AS received_on, label, payer, amount_cents, method, notes
     FROM other_income WHERE received_on BETWEEN ?::date AND ?::date ORDER BY received_on DESC, created_at DESC LIMIT ?::int`,
  ).bind(from, to, limit).all<{ id: string; received_on: string; label: string; payer: string; amount_cents: number; method: string; notes: string }>();
  return rows.results.map((row) => ({
    id: row.id, receivedOn: row.received_on, label: row.label, payer: row.payer, amountCents: Number(row.amount_cents), method: row.method, notes: row.notes,
  }));
}

async function tripRows(from: string, to: string, limit: number): Promise<MoneyBook["trips"]> {
  const rows = await database().prepare(
    `SELECT t.id, t.driven_on::text AS driven_on, t.driver, t.from_place, t.to_place, t.purpose, t.miles_tenths, t.rate_mills, t.event_id,
            coalesce(e.name, '') AS event_name
     FROM mileage_trips t LEFT JOIN events e ON e.id = t.event_id
     WHERE t.driven_on BETWEEN ?::date AND ?::date ORDER BY t.driven_on DESC, t.created_at DESC LIMIT ?::int`,
  ).bind(from, to, limit).all<{
    id: string; driven_on: string; driver: string; from_place: string; to_place: string; purpose: string;
    miles_tenths: number; rate_mills: number | null; event_id: string | null; event_name: string;
  }>();
  return rows.results.map((row) => ({
    id: row.id, drivenOn: row.driven_on, driver: row.driver, fromPlace: row.from_place, toPlace: row.to_place, purpose: row.purpose,
    miles: Number(row.miles_tenths) / 10, rateMills: row.rate_mills, valueCents: tripValueCents(Number(row.miles_tenths), row.rate_mills),
    eventId: row.event_id, eventName: row.event_name,
  }));
}

function write(actor: OfficeActor) {
  assertOffice(actor.role, "payments.write");
}

async function record(actor: OfficeActor, action: string, entity: string, subjectId: string, before: unknown, after: unknown) {
  await audit({ actorEmail: actor.email, userId: actor.userId, ip: actor.ip, action, entity, subjectId, before, after });
}

export async function saveExpense(actor: OfficeActor, input: {
  id?: string | null; spentOn: string; label: string; payee?: string; category: string; amountCents: number; method?: string; notes?: string;
}) {
  write(actor);
  const day = requireDay(input.spentOn, "the day the money was spent");
  const label = clip(input.label, 200);
  if (!label) throw new AppError("Say what the money was for.", 400);
  if (!(expenseCategories as readonly string[]).includes(input.category)) throw new AppError("Choose a type of expense.", 400);
  const amount = requireCents(input.amountCents, "an amount");
  const values = [day, label, clip(input.payee, 200), input.category, amount, clip(input.method, 60), clip(input.notes, 2000)];
  const after = { spentOn: day, label, category: input.category, amountCents: amount };
  if (input.id) {
    const id = requireId(input.id, "That expense");
    const before = await database().prepare("SELECT spent_on::text AS spent_on, label, category, amount_cents FROM office_expenses WHERE id = ?").bind(id).first();
    if (!before) throw new AppError("That expense was not found.", 404);
    await database().prepare("UPDATE office_expenses SET spent_on = ?::date, label = ?, payee = ?, category = ?, amount_cents = ?, method = ?, notes = ? WHERE id = ?")
      .bind(...values, id).run();
    await record(actor, "office_expense_updated", "office_expenses", id, before, after);
    return id;
  }
  const id = crypto.randomUUID();
  await database().prepare("INSERT INTO office_expenses (id, spent_on, label, payee, category, amount_cents, method, notes, created_by) VALUES (?, ?::date, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, ...values, actor.userId).run();
  await record(actor, "office_expense_created", "office_expenses", id, undefined, after);
  return id;
}

export async function saveIncome(actor: OfficeActor, input: {
  id?: string | null; receivedOn: string; label: string; payer?: string; amountCents: number; method?: string; notes?: string;
}) {
  write(actor);
  const day = requireDay(input.receivedOn, "the day the money came in");
  const label = clip(input.label, 200);
  if (!label) throw new AppError("Say what the money was for.", 400);
  const amount = requireCents(input.amountCents, "an amount");
  const values = [day, label, clip(input.payer, 200), amount, clip(input.method, 60), clip(input.notes, 2000)];
  const after = { receivedOn: day, label, amountCents: amount };
  if (input.id) {
    const id = requireId(input.id, "That income");
    const before = await database().prepare("SELECT received_on::text AS received_on, label, amount_cents FROM other_income WHERE id = ?").bind(id).first();
    if (!before) throw new AppError("That income was not found.", 404);
    await database().prepare("UPDATE other_income SET received_on = ?::date, label = ?, payer = ?, amount_cents = ?, method = ?, notes = ? WHERE id = ?")
      .bind(...values, id).run();
    await record(actor, "other_income_updated", "other_income", id, before, after);
    return id;
  }
  const id = crypto.randomUUID();
  await database().prepare("INSERT INTO other_income (id, received_on, label, payer, amount_cents, method, notes, created_by) VALUES (?, ?::date, ?, ?, ?, ?, ?, ?)")
    .bind(id, ...values, actor.userId).run();
  await record(actor, "other_income_created", "other_income", id, undefined, after);
  return id;
}

export async function saveTrip(actor: OfficeActor, input: {
  id?: string | null; drivenOn: string; driver?: string; fromPlace?: string; toPlace?: string; purpose?: string;
  miles: number; rateMills?: number | null; eventId?: string | null;
}) {
  write(actor);
  const day = requireDay(input.drivenOn, "the day of the trip");
  const tenths = Math.round(input.miles * 10);
  if (!Number.isFinite(input.miles) || tenths < 1 || tenths > 100_000) throw new AppError("Enter the miles driven.", 400);
  const rate = input.rateMills ?? null;
  if (rate !== null && (!Number.isInteger(rate) || rate < 0 || rate > 10_000)) throw new AppError("Enter the rate per mile in cents, or leave it blank.", 400);
  const toPlace = clip(input.toPlace, 200);
  if (!toPlace) throw new AppError("Say where the trip went.", 400);
  const eventId = input.eventId ? requireId(input.eventId, "That event") : null;
  if (eventId && !(await database().prepare("SELECT id FROM events WHERE id = ?").bind(eventId).first())) throw new AppError("That event was not found.", 404);
  const values = [day, clip(input.driver, 120), clip(input.fromPlace, 200), toPlace, clip(input.purpose, 300), tenths, rate, eventId];
  const after = { drivenOn: day, miles: tenths / 10, rateMills: rate, eventId };
  if (input.id) {
    const id = requireId(input.id, "That trip");
    const before = await database().prepare("SELECT driven_on::text AS driven_on, miles_tenths, rate_mills, event_id FROM mileage_trips WHERE id = ?").bind(id).first();
    if (!before) throw new AppError("That trip was not found.", 404);
    await database().prepare("UPDATE mileage_trips SET driven_on = ?::date, driver = ?, from_place = ?, to_place = ?, purpose = ?, miles_tenths = ?, rate_mills = ?, event_id = ? WHERE id = ?")
      .bind(...values, id).run();
    await record(actor, "mileage_trip_updated", "mileage_trips", id, before, after);
    return id;
  }
  const id = crypto.randomUUID();
  await database().prepare("INSERT INTO mileage_trips (id, driven_on, driver, from_place, to_place, purpose, miles_tenths, rate_mills, event_id, created_by) VALUES (?, ?::date, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, ...values, actor.userId).run();
  await record(actor, "mileage_trip_created", "mileage_trips", id, undefined, after);
  return id;
}

export const moneyRowTables = { expense: "office_expenses", income: "other_income", trip: "mileage_trips" } as const;

export async function removeMoneyRow(actor: OfficeActor, kind: keyof typeof moneyRowTables, rawId: string) {
  write(actor);
  const id = requireId(rawId, "That row");
  const table = moneyRowTables[kind];
  const before = await database().prepare(`DELETE FROM ${table} WHERE id = ? RETURNING *`).bind(id).first();
  if (!before) throw new AppError("That row was not found.", 404);
  await record(actor, `${table}_deleted`, table, id, before, undefined);
}

const receiptTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"]);

export async function attachReceipt(actor: OfficeActor, rawId: string, file: { bytes: Uint8Array; filename: string; contentType: string }) {
  write(actor);
  const id = requireId(rawId, "That expense");
  if (!receiptTypes.has(file.contentType)) throw new AppError("Use a photo (JPG, PNG, WEBP, HEIC) or a PDF.", 400);
  const expense = await database().prepare("SELECT id, receipt_file_id FROM office_expenses WHERE id = ?").bind(id).first<{ id: string; receipt_file_id: string | null }>();
  if (!expense) throw new AppError("That expense was not found.", 404);
  const saved = await saveEventFile({ ...file, kind: "expense_receipt", actorEmail: actor.email, userId: actor.userId, ip: actor.ip });
  await database().prepare("UPDATE office_expenses SET receipt_file_id = ? WHERE id = ?").bind(saved.id, id).run();
  await record(actor, "office_expense_receipt", "office_expenses", id, { receiptFileId: expense.receipt_file_id }, { receiptFileId: saved.id });
}

export async function readReceipt(role: Role, rawId: string) {
  assertOffice(role, "payments.read");
  const row = await database().prepare("SELECT receipt_file_id FROM office_expenses WHERE id = ?").bind(requireId(rawId, "That expense")).first<{ receipt_file_id: string | null }>();
  if (!row?.receipt_file_id) throw new AppError("No receipt is saved for that expense.", 404);
  return readStoredFile(row.receipt_file_id);
}

export async function moneyCsv(role: Role, kind: string, range: { from?: string | null; to?: string | null }) {
  assertOffice(role, "payments.read");
  const { from, to } = await periodOrYear(range.from, range.to);
  if (kind === "expense") {
    const rows = await expenseRows(from, to, ALL_ROWS);
    return toCsv(["Date", "What", "Paid to", "Type", "Amount", "How paid", "Receipt saved", "Notes"],
      rows.map((r) => [r.spentOn, r.label, r.payee, r.category, dollarsText(r.amountCents), r.method, r.hasReceipt ? "yes" : "no", r.notes]));
  }
  if (kind === "income") {
    const rows = await incomeRows(from, to, ALL_ROWS);
    return toCsv(["Date", "What", "From", "Amount", "How paid", "Notes"], rows.map((r) => [r.receivedOn, r.label, r.payer, dollarsText(r.amountCents), r.method, r.notes]));
  }
  if (kind === "trip") {
    const rows = await tripRows(from, to, ALL_ROWS);
    return toCsv(["Date", "Driver", "From", "To", "Why", "Event", "Miles", "Cents per mile", "Value"],
      rows.map((r) => [r.drivenOn, r.driver, r.fromPlace, r.toPlace, r.purpose, r.eventName, r.miles, r.rateMills === null ? "" : r.rateMills / 10, dollarsText(r.valueCents)]));
  }
  throw new AppError("Choose expenses, other income, or trips.", 400);
}
