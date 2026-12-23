import { audit } from "@/lib/audit";
import { can, type Role } from "@/lib/authz";
import { dollarsText, toCsv } from "@/lib/csv";
import { AppError } from "@/lib/errors";
import { assertOffice, clip, database, officeToday, periodOrYear, requireDay, requireId, type OfficeActor } from "@/lib/office-input";

// Staff pay: what each person is owed, their hours, and what was paid. Saving a payment here is a record.
// No money moves from this app. An event is owed on its date; a paid event or timesheet can't be paid again.

export type OwedLine = { kind: "event" | "hours"; id: string; label: string; date: string | null; amountCents: number };

export type PayrollPerson = {
  id: string;
  name: string;
  active: boolean;
  owed: OwedLine[];
  owedCents: number;
  comingUp: OwedLine[];
  noPaySet: { id: string; label: string; date: string | null }[];
};

export type HoursRow = {
  id: string;
  staffId: string;
  staffName: string;
  eventName: string;
  eventHasSetPay: boolean;
  workedOn: string;
  hours: number;
  note: string;
  status: "waiting" | "approved" | "declined";
  rateCents: number | null;
  payCents: number | null;
  paid: boolean;
};

export type StaffPayment = {
  id: string;
  staffId: string | null;
  staffName: string;
  paidOn: string;
  method: string;
  reference: string;
  notes: string;
  totalCents: number;
  recordedBy: string;
  voidedAt: string | null;
  voidReason: string;
  lines: { kind: string; label: string; date: string | null; amountCents: number }[];
};

function readPay(role: Role) {
  assertOffice(role, "payments.read");
  assertOffice(role, "assignments.read");
}

function writePay(role: Role) {
  readPay(role);
  assertOffice(role, "payments.write");
}

type AssignmentRow = { id: string; staff_id: string; role_label: string; payout_cents: number | null; event_name: string; event_date: string | null };

async function unpaidAssignments(staffId: string | null) {
  const rows = await database().prepare(
    `SELECT a.id, a.staff_id, a.role_label, a.payout_cents, e.name AS event_name, e.event_date::text AS event_date
     FROM assignments a
     JOIN events e ON e.id = a.event_id
     LEFT JOIN bookings b ON b.event_id = e.id
     WHERE a.status <> 'declined' AND e.status <> 'cancelled' AND coalesce(b.status, '') <> 'canceled'
       AND (?::uuid IS NULL OR a.staff_id = ?::uuid)
       AND NOT EXISTS (SELECT 1 FROM staff_payment_lines l WHERE l.assignment_id = a.id AND NOT l.voided)
     ORDER BY e.event_date NULLS LAST, e.name, a.role_label`,
  ).bind(staffId, staffId).all<AssignmentRow>();
  return rows.results;
}

async function hoursRows(where: string, args: unknown[]): Promise<HoursRow[]> {
  const rows = await database().prepare(
    `SELECT h.id, h.staff_id, s.name AS staff_name, coalesce(e.name, '') AS event_name, h.worked_on::text AS worked_on, h.minutes, h.note, h.status,
            h.rate_cents, h.pay_cents,
            EXISTS (SELECT 1 FROM staff_payment_lines l WHERE l.work_hours_id = h.id AND NOT l.voided) AS paid,
            EXISTS (SELECT 1 FROM assignments a WHERE a.staff_id = h.staff_id AND a.event_id = h.event_id AND a.status <> 'declined' AND a.payout_cents IS NOT NULL) AS event_has_set_pay
     FROM work_hours h JOIN staff s ON s.id = h.staff_id LEFT JOIN events e ON e.id = h.event_id
     ${where}`,
  ).bind(...args).all<{
    id: string; staff_id: string; staff_name: string; event_name: string; worked_on: string; minutes: number; note: string;
    status: HoursRow["status"]; rate_cents: number | null; pay_cents: number | null; paid: boolean; event_has_set_pay: boolean;
  }>();
  return rows.results.map((row) => ({
    id: row.id, staffId: row.staff_id, staffName: row.staff_name, eventName: row.event_name, eventHasSetPay: Boolean(row.event_has_set_pay),
    workedOn: row.worked_on, hours: Math.round((Number(row.minutes) / 60) * 100) / 100, note: row.note, status: row.status,
    rateCents: row.rate_cents, payCents: row.pay_cents, paid: Boolean(row.paid),
  }));
}

const unpaidHours = (staffId: string | null) => hoursRows(
  `WHERE h.status = 'approved' AND (?::uuid IS NULL OR h.staff_id = ?::uuid)
     AND NOT EXISTS (SELECT 1 FROM staff_payment_lines l WHERE l.work_hours_id = h.id AND NOT l.voided)
   ORDER BY h.worked_on, h.created_at`, [staffId, staffId]);

const eventLabel = (row: AssignmentRow) => [row.event_name || "Event", row.role_label].filter(Boolean).join(" · ");
const hoursLabel = (row: HoursRow) => [`${row.hours} hours`, row.eventName, row.note].filter(Boolean).join(" · ").slice(0, 200);
const hoursLine = (row: HoursRow): OwedLine => ({ kind: "hours", id: row.id, label: hoursLabel(row), date: row.workedOn, amountCents: Number(row.payCents) });

function splitAssignments(rows: AssignmentRow[], today: string) {
  const owed: OwedLine[] = [];
  const comingUp: OwedLine[] = [];
  const noPaySet: PayrollPerson["noPaySet"] = [];
  for (const row of rows) {
    if (row.payout_cents === null) {
      noPaySet.push({ id: row.id, label: eventLabel(row), date: row.event_date });
      continue;
    }
    const line: OwedLine = { kind: "event", id: row.id, label: eventLabel(row), date: row.event_date, amountCents: Number(row.payout_cents) };
    (row.event_date && row.event_date <= today ? owed : comingUp).push(line);
  }
  return { owed, comingUp, noPaySet };
}

const total = (lines: { amountCents: number }[]) => lines.reduce((sum, line) => sum + line.amountCents, 0);

async function payments(where: string, args: unknown[], limit: number): Promise<StaffPayment[]> {
  const rows = await database().prepare(
    `SELECT p.id, p.staff_id, p.staff_name, p.paid_on::text AS paid_on, p.method, p.reference, p.notes, p.total_cents, p.recorded_by, p.voided_at, p.void_reason,
            coalesce((SELECT jsonb_agg(jsonb_build_object('kind', l.kind, 'label', l.label, 'date', l.worked_on, 'amountCents', l.amount_cents) ORDER BY l.kind, l.worked_on, l.label)
                      FROM staff_payment_lines l WHERE l.payment_id = p.id), '[]'::jsonb)::text AS lines
     FROM staff_payments p ${where}
     ORDER BY p.paid_on DESC, p.created_at DESC LIMIT ?::int`,
  ).bind(...args, limit).all<{
    id: string; staff_id: string | null; staff_name: string; paid_on: string; method: string; reference: string; notes: string;
    total_cents: number; recorded_by: string; voided_at: string | null; void_reason: string; lines: string;
  }>();
  return rows.results.map((row) => ({
    id: row.id, staffId: row.staff_id, staffName: row.staff_name, paidOn: row.paid_on, method: row.method, reference: row.reference, notes: row.notes,
    totalCents: Number(row.total_cents), recordedBy: row.recorded_by, voidedAt: row.voided_at, voidReason: row.void_reason,
    lines: JSON.parse(row.lines) as StaffPayment["lines"],
  }));
}

async function staffSeeOwnPay() {
  const row = await database().prepare("SELECT staff_see_own_pay FROM business_settings WHERE id = 'default'").first<{ staff_see_own_pay: boolean }>();
  return row?.staff_see_own_pay === true;
}

export async function payrollDesk(role: Role) {
  readPay(role);
  const today = await officeToday();
  const [staff, assignments, approved, waiting, recentHours, recentPayments, seeOwnPay, events] = await Promise.all([
    database().prepare("SELECT id, name, active FROM staff ORDER BY active DESC, name").all<{ id: string; name: string; active: boolean }>(),
    unpaidAssignments(null),
    unpaidHours(null),
    hoursRows("WHERE h.status = 'waiting' ORDER BY h.worked_on, h.created_at", []),
    hoursRows("WHERE h.status <> 'waiting' ORDER BY h.decided_at DESC NULLS LAST LIMIT 40", []),
    payments("", [], 100),
    staffSeeOwnPay(),
    database().prepare(
      `SELECT id, name, event_date::text AS event_date FROM events
       WHERE status <> 'cancelled' AND event_date BETWEEN CURRENT_DATE - 90 AND CURRENT_DATE + 14 ORDER BY event_date DESC LIMIT 200`,
    ).all<{ id: string; name: string; event_date: string }>(),
  ]);
  const people: PayrollPerson[] = staff.results.map((person) => {
    const split = splitAssignments(assignments.filter((row) => row.staff_id === person.id), today);
    const owed = [...split.owed, ...approved.filter((row) => row.staffId === person.id).map(hoursLine)];
    return { id: person.id, name: person.name, active: person.active !== false, ...split, owed, owedCents: total(owed) };
  });
  return {
    today,
    canWrite: can(role, "payments.write"),
    canSetVisibility: can(role, "settings.write"),
    staffSeeOwnPay: seeOwnPay,
    owedCents: people.reduce((sum, person) => sum + person.owedCents, 0),
    comingUpCents: people.reduce((sum, person) => sum + total(person.comingUp), 0),
    people,
    waiting,
    recentHours,
    payments: recentPayments,
    events: events.results.map((row) => ({ id: row.id, label: `${row.event_date} · ${row.name || "Event"}` })),
  };
}

export type PayrollDesk = Awaited<ReturnType<typeof payrollDesk>>;

async function record(actor: OfficeActor, action: string, entity: string, subjectId: string, before: unknown, after: unknown) {
  await audit({ actorEmail: actor.email, userId: actor.userId, ip: actor.ip, action, entity, subjectId, before, after });
}

/** Sets or clears the pay for one person on one event. A paid event is locked until that payment is voided. */
export async function setEventPay(actor: OfficeActor, rawId: string, amountCents: number | null) {
  writePay(actor.role);
  const id = requireId(rawId, "That assignment");
  if (amountCents !== null && (!Number.isInteger(amountCents) || amountCents < 0 || amountCents > 100_000_000)) throw new AppError("Enter the pay as an amount of $0 or more, or leave it blank.", 400);
  const before = await database().prepare("SELECT payout_cents FROM assignments WHERE id = ?").bind(id).first<{ payout_cents: number | null }>();
  if (!before) throw new AppError("That assignment was not found.", 404);
  const saved = await database().prepare(
    `UPDATE assignments SET payout_cents = ?::int WHERE id = ?
       AND NOT EXISTS (SELECT 1 FROM staff_payment_lines l WHERE l.assignment_id = assignments.id AND NOT l.voided) RETURNING id`,
  ).bind(amountCents, id).first<{ id: string }>();
  if (!saved) throw new AppError("That event was already paid. Cancel the payment first to change it.", 409);
  await record(actor, "event_pay_set", "assignments", id, { payoutCents: before.payout_cents }, { payoutCents: amountCents });
}

function minutesOf(hours: number) {
  const minutes = Math.round(hours * 60);
  if (!Number.isFinite(hours) || minutes < 1 || minutes > 1440) throw new AppError("Enter hours between 0 and 24.", 400);
  return minutes;
}

const hourlyPay = (minutes: number, rateCents: number) => Math.round((minutes * rateCents) / 60);

function requireRate(rateCents: number | null | undefined) {
  if (rateCents === null || rateCents === undefined || !Number.isInteger(rateCents) || rateCents < 0 || rateCents > 10_000_000) throw new AppError("Enter the hourly rate.", 400);
  return rateCents;
}

type HoursInput = { workedOn: string; hours: number; note?: string; eventId?: string | null };

async function checkedHours(staffId: string, input: HoursInput, mustBeAssigned: boolean) {
  const day = requireDay(input.workedOn, "the day worked");
  if (day > (await officeToday())) throw new AppError("That day hasn't happened yet.", 400);
  const minutes = minutesOf(input.hours);
  const eventId = input.eventId ? requireId(input.eventId, "That event") : null;
  if (eventId) {
    const event = await database().prepare(
      `SELECT e.id FROM events e WHERE e.id = ? AND (NOT ?::boolean OR EXISTS (SELECT 1 FROM assignments a WHERE a.event_id = e.id AND a.staff_id = ? AND a.status <> 'declined'))`,
    ).bind(eventId, mustBeAssigned, staffId).first();
    if (!event) throw new AppError("That event was not found.", 404);
  }
  const already = await database().prepare("SELECT coalesce(sum(minutes), 0)::int AS minutes FROM work_hours WHERE staff_id = ? AND worked_on = ?::date AND status <> 'declined'")
    .bind(staffId, day).first<{ minutes: number }>();
  if (Number(already?.minutes ?? 0) + minutes > 1440) throw new AppError("That adds up to more than 24 hours on one day.", 400);
  return { day, minutes, eventId, note: clip(input.note, 500) };
}

/** The office adds hours it already agrees with, so they are saved as approved. */
export async function addHours(actor: OfficeActor, rawStaffId: string, input: HoursInput & { rateCents: number | null }) {
  writePay(actor.role);
  const staffId = requireId(rawStaffId, "That staff member");
  if (!(await database().prepare("SELECT id FROM staff WHERE id = ?").bind(staffId).first())) throw new AppError("That staff member was not found.", 404);
  const rate = requireRate(input.rateCents);
  const hours = await checkedHours(staffId, input, false);
  const id = crypto.randomUUID();
  const pay = hourlyPay(hours.minutes, rate);
  await database().prepare(
    `INSERT INTO work_hours (id, staff_id, event_id, worked_on, minutes, note, status, rate_cents, pay_cents, decided_by, decided_at)
     VALUES (?, ?, ?, ?::date, ?, ?, 'approved', ?, ?, ?, now())`,
  ).bind(id, staffId, hours.eventId, hours.day, hours.minutes, hours.note, rate, pay, actor.email).run();
  await record(actor, "work_hours_added", "work_hours", id, undefined, { staffId, workedOn: hours.day, minutes: hours.minutes, rateCents: rate, payCents: pay });
  return id;
}

export async function decideHours(actor: OfficeActor, rawId: string, decision: "approve" | "decline", rateCents?: number | null) {
  writePay(actor.role);
  const id = requireId(rawId, "Those hours");
  const rate = decision === "approve" ? requireRate(rateCents) : null;
  const saved = await database().prepare(
    `UPDATE work_hours SET status = ?, rate_cents = ?::int,
       pay_cents = CASE WHEN ?::int IS NULL THEN NULL ELSE round(minutes::numeric * ?::int / 60)::int END,
       decided_by = ?, decided_at = now()
     WHERE id = ? AND status = 'waiting' RETURNING pay_cents`,
  ).bind(decision === "approve" ? "approved" : "declined", rate, rate, rate, actor.email, id).first<{ pay_cents: number | null }>();
  if (!saved) throw new AppError("Those hours were already answered. Refresh the page.", 409);
  await record(actor, `work_hours_${decision === "approve" ? "approved" : "declined"}`, "work_hours", id, undefined, { rateCents: rate, payCents: saved.pay_cents });
}

export type PaymentInput = {
  staffId: string;
  paidOn: string;
  method?: string;
  reference?: string;
  notes?: string;
  assignmentIds: string[];
  hoursIds: string[];
  extras: { label: string; amountCents: number }[];
  /** The total the office saw. A different total means something changed, and nothing is saved. */
  expectedTotalCents: number;
};

export async function recordPayment(actor: OfficeActor, input: PaymentInput) {
  writePay(actor.role);
  const staffId = requireId(input.staffId, "That staff member");
  const person = await database().prepare("SELECT name FROM staff WHERE id = ?").bind(staffId).first<{ name: string }>();
  if (!person) throw new AppError("That staff member was not found.", 404);
  const paidOn = requireDay(input.paidOn, "the day you paid");
  if (paidOn > (await officeToday())) throw new AppError("Record a payment on or after the day it happens.", 400);

  const assignmentIds = [...new Set(input.assignmentIds)];
  const hoursIds = [...new Set(input.hoursIds)];
  const [assignments, hours] = await Promise.all([unpaidAssignments(staffId), unpaidHours(staffId)]);
  const stale = new AppError("Something here was already paid or changed. Refresh the page and check it again.", 409);
  const lines = [
    ...assignmentIds.map((id) => {
      const row = assignments.find((item) => item.id === id);
      if (!row || row.payout_cents === null) throw stale;
      return { kind: "event", assignmentId: id, hoursId: null, label: eventLabel(row), date: row.event_date, amountCents: Number(row.payout_cents) };
    }),
    ...hoursIds.map((id) => {
      const row = hours.find((item) => item.id === id);
      if (!row) throw stale;
      return { kind: "hours", assignmentId: null, hoursId: id, label: hoursLabel(row), date: row.workedOn, amountCents: Number(row.payCents) };
    }),
    ...input.extras.map((extra) => {
      const label = clip(extra.label, 200);
      if (!label) throw new AppError("Say what the extra line is for.", 400);
      if (!Number.isInteger(extra.amountCents) || extra.amountCents === 0 || Math.abs(extra.amountCents) > 100_000_000) throw new AppError("Enter an amount for the extra line. Use a minus to take money off.", 400);
      return { kind: "extra", assignmentId: null, hoursId: null, label, date: null, amountCents: extra.amountCents };
    }),
  ];
  if (!lines.length) throw new AppError("Tick at least one thing to pay.", 400);
  const totalCents = total(lines);
  if (totalCents < 0) throw new AppError("The total can't be below $0.", 400);
  if (totalCents !== input.expectedTotalCents) throw stale;

  const id = crypto.randomUUID();
  const db = database();
  try {
    await db.batch([
      db.prepare("INSERT INTO staff_payments (id, staff_id, staff_name, paid_on, method, reference, notes, total_cents, recorded_by) VALUES (?, ?, ?, ?::date, ?, ?, ?, ?, ?)")
        .bind(id, staffId, person.name, paidOn, clip(input.method, 60), clip(input.reference, 120), clip(input.notes, 1000), totalCents, actor.email),
      ...lines.map((line) => db.prepare(
        "INSERT INTO staff_payment_lines (id, payment_id, kind, assignment_id, work_hours_id, label, worked_on, amount_cents) VALUES (?, ?, ?, ?, ?, ?, ?::date, ?)",
      ).bind(crypto.randomUUID(), id, line.kind, line.assignmentId, line.hoursId, line.label, line.date, line.amountCents)),
    ]);
  } catch (error) {
    // Two people saving at once: the unique index lets only the first one through.
    if (/staff_payment_lines_(assignment|hours)_once|duplicate key/.test(String(error))) throw stale;
    throw error;
  }
  await record(actor, "staff_payment_recorded", "staff_payments", id, undefined, { staffId, staffName: person.name, paidOn, totalCents, lines: lines.length });
  return id;
}

export async function voidPayment(actor: OfficeActor, rawId: string, reason: string) {
  writePay(actor.role);
  const id = requireId(rawId, "That payment");
  const why = clip(reason, 500);
  if (!why) throw new AppError("Say why this payment is being cancelled.", 400);
  const saved = await database().prepare(
    `WITH gone AS (
       UPDATE staff_payments SET voided_at = now(), voided_by = ?, void_reason = ? WHERE id = ? AND voided_at IS NULL RETURNING id
     ), freed AS (
       UPDATE staff_payment_lines SET voided = true WHERE payment_id IN (SELECT id FROM gone) RETURNING id
     )
     SELECT (SELECT count(*)::int FROM gone) AS gone, (SELECT count(*)::int FROM freed) AS lines`,
  ).bind(actor.email, why, id).first<{ gone: number; lines: number }>();
  if (!saved?.gone) throw new AppError("That payment was not found, or it was already cancelled.", 404);
  await record(actor, "staff_payment_voided", "staff_payments", id, undefined, { reason: why, lines: saved.lines });
}

export async function setStaffSeeOwnPay(actor: OfficeActor, visible: boolean) {
  assertOffice(actor.role, "settings.write");
  const before = await staffSeeOwnPay();
  const saved = await database().prepare("UPDATE business_settings SET staff_see_own_pay = ?::boolean WHERE id = 'default' RETURNING id").bind(visible).first();
  if (!saved) throw new AppError("Save your company details on the Settings page first, then turn this on.", 409);
  await record(actor, "staff_pay_visibility", "business_settings", "default", { staffSeeOwnPay: before }, { staffSeeOwnPay: visible });
}

export async function paymentsCsv(role: Role, range: { from?: string | null; to?: string | null }) {
  readPay(role);
  const { from, to } = await periodOrYear(range.from, range.to);
  const rows = await payments("WHERE p.paid_on BETWEEN ?::date AND ?::date", [from, to], 1_000_000);
  return toCsv(["Paid on", "Name", "For", "Work date", "Amount", "How paid", "Reference", "Notes", "Cancelled"],
    rows.flatMap((payment) => payment.lines.map((line) => [
      payment.paidOn, payment.staffName, line.label, line.date, dollarsText(line.amountCents), payment.method, payment.reference, payment.notes, payment.voidedAt ? "yes" : "no",
    ])));
}

// ---------- The signed-in staff member's own view ----------

export type OwnPay = {
  visible: boolean;
  today: string;
  hours: { id: string; workedOn: string; hours: number; note: string; eventName: string; status: string; paid: boolean; payCents: number | null }[];
  events: { id: string; label: string }[];
  owed: OwedLine[];
  comingUp: OwedLine[];
  paid: { id: string; paidOn: string; method: string; totalCents: number; lines: StaffPayment["lines"] }[];
};

export async function ownPay(staffId: string): Promise<OwnPay> {
  const today = await officeToday();
  const visible = await staffSeeOwnPay();
  const [mine, events] = await Promise.all([
    hoursRows("WHERE h.staff_id = ? ORDER BY h.worked_on DESC, h.created_at DESC LIMIT 60", [staffId]),
    database().prepare(
      `SELECT e.id, e.name, e.event_date::text AS event_date FROM assignments a JOIN events e ON e.id = a.event_id
       WHERE a.staff_id = ? AND a.status <> 'declined' AND e.event_date <= ?::date ORDER BY e.event_date DESC LIMIT 40`,
    ).bind(staffId, today).all<{ id: string; name: string; event_date: string }>(),
  ]);
  const base = {
    visible,
    today,
    hours: mine.map((row) => ({
      id: row.id, workedOn: row.workedOn, hours: row.hours, note: row.note, eventName: row.eventName, status: row.status, paid: row.paid, payCents: visible ? row.payCents : null,
    })),
    events: [...new Map(events.results.map((row) => [row.id, { id: row.id, label: `${row.event_date} · ${row.name || "Event"}` }])).values()],
  };
  if (!visible) return { ...base, owed: [], comingUp: [], paid: [] };
  const [assignments, approved, history] = await Promise.all([
    unpaidAssignments(staffId),
    unpaidHours(staffId),
    payments("WHERE p.staff_id = ? AND p.voided_at IS NULL", [staffId], 60),
  ]);
  const split = splitAssignments(assignments, today);
  return {
    ...base,
    owed: [...split.owed, ...approved.map(hoursLine)],
    comingUp: split.comingUp,
    paid: history.map(({ id, paidOn, method, totalCents, lines }) => ({ id, paidOn, method, totalCents, lines })),
  };
}

export async function sendOwnHours(actor: OfficeActor, staffId: string, input: HoursInput) {
  const hours = await checkedHours(staffId, input, true);
  const id = crypto.randomUUID();
  await database().prepare("INSERT INTO work_hours (id, staff_id, event_id, worked_on, minutes, note) VALUES (?, ?, ?, ?::date, ?, ?)")
    .bind(id, staffId, hours.eventId, hours.day, hours.minutes, hours.note).run();
  await record(actor, "work_hours_sent", "work_hours", id, undefined, { staffId, workedOn: hours.day, minutes: hours.minutes });
  return id;
}

export async function removeOwnHours(actor: OfficeActor, staffId: string, rawId: string) {
  const id = requireId(rawId, "Those hours");
  const gone = await database().prepare("DELETE FROM work_hours WHERE id = ? AND staff_id = ? AND status = 'waiting' RETURNING id").bind(id, staffId).first();
  if (!gone) throw new AppError("Only hours the office hasn't answered can be removed.", 409);
  await record(actor, "work_hours_removed", "work_hours", id, { staffId }, undefined);
}
