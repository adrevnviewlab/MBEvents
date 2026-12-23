import { audit } from "@/lib/audit";
import { can, type Role } from "@/lib/authz";
import { businessTimezoneOrDefault } from "@/lib/business-settings";
import { AppError } from "@/lib/errors";
import { assertOffice, clip, database, officeToday, requireDay, requireId, type OfficeActor } from "@/lib/office-input";

// A person's own note of a call, text, email, or meeting that happened. Nothing here sends anything.

export const contactKinds = ["call", "text", "email", "meeting", "other"] as const;
export type ContactKind = (typeof contactKinds)[number];

export type ContactSubject = { kind: "client" | "lead"; id: string };
export type ContactItem = {
  id: string;
  kind: ContactKind;
  direction: "in" | "out";
  summary: string;
  happenedAt: string;
  actorEmail: string;
  leadId: string | null;
};
export type ContactDesk = { items: ContactItem[]; canWrite: boolean; today: string };

const readPermission = { client: "customers.read", lead: "leads.read" } as const;

async function requireSubject(subject: ContactSubject) {
  const label = subject.kind === "client" ? "That client" : "That lead";
  const id = requireId(subject.id, label);
  const row = subject.kind === "client"
    ? await database().prepare("SELECT false AS merged FROM customers WHERE id = ?").bind(id).first<{ merged: boolean }>()
    : await database().prepare("SELECT merged_into_id IS NOT NULL AS merged FROM leads WHERE id = ?").bind(id).first<{ merged: boolean }>();
  if (!row) throw new AppError(`${label} was not found.`, 404);
  return { id, merged: row.merged };
}

/** A client's log also shows what was logged on that client's leads. */
export async function contactDesk(role: Role, subject: ContactSubject): Promise<ContactDesk> {
  assertOffice(role, readPermission[subject.kind]);
  const { id, merged } = await requireSubject(subject);
  const where = subject.kind === "client"
    ? "customer_id = ? OR lead_id IN (SELECT id FROM leads WHERE customer_id = ?)"
    : "lead_id = ? OR lead_id = ?";
  const rows = await database().prepare(
    `SELECT id, kind, direction, summary, happened_at, actor_email, lead_id
     FROM contact_log WHERE ${where} ORDER BY happened_at DESC, created_at DESC LIMIT 200`,
  ).bind(id, id).all<{ id: string; kind: ContactKind; direction: "in" | "out"; summary: string; happened_at: string; actor_email: string; lead_id: string | null }>();
  return {
    items: rows.results.map((row) => ({
      id: row.id,
      kind: row.kind,
      direction: row.direction,
      summary: row.summary,
      happenedAt: row.happened_at,
      actorEmail: row.actor_email,
      leadId: row.lead_id,
    })),
    canWrite: can(role, "leads.write") && !merged,
    today: await officeToday(),
  };
}

export async function addContact(actor: OfficeActor, subject: ContactSubject, input: { kind: ContactKind; direction: "in" | "out"; summary: string; day?: string | null }) {
  assertOffice(actor.role, readPermission[subject.kind]);
  assertOffice(actor.role, "leads.write");
  const { id: subjectId, merged } = await requireSubject(subject);
  if (merged) throw new AppError("That inquiry was merged. Log it on the one that was kept.", 409);
  const summary = clip(input.summary, 2000);
  if (!summary) throw new AppError("Write what was said.", 400);
  const today = await officeToday();
  const day = input.day ? requireDay(input.day, "a real day") : today;
  if (day > today) throw new AppError("That day has not happened yet. Add a follow-up task for it.", 400);
  const zone = await businessTimezoneOrDefault();
  const id = crypto.randomUUID();
  await database().prepare(
    `INSERT INTO contact_log (id, customer_id, lead_id, kind, direction, summary, happened_at, actor_email)
     VALUES (?, ?, ?, ?, ?, ?, CASE WHEN ?::boolean THEN now() ELSE (?::date + time '12:00') AT TIME ZONE ? END, ?)`,
  ).bind(id, subject.kind === "client" ? subjectId : null, subject.kind === "lead" ? subjectId : null, input.kind, input.direction, summary, day === today, day, zone, actor.email).run();
  await audit({
    actorEmail: actor.email, userId: actor.userId, ip: actor.ip, action: "contact_logged", entity: "contact_log", subjectId: id,
    after: { on: subject.kind, onId: subjectId, kind: input.kind, direction: input.direction, day },
  });
  return id;
}

/** People remove their own notes. A manager can remove anyone's. */
export async function removeContact(actor: OfficeActor, value: string) {
  assertOffice(actor.role, "leads.write");
  const id = requireId(value, "That note");
  const manager = can(actor.role, "audit.read");
  const removed = await database().prepare(
    "DELETE FROM contact_log WHERE id = ? AND (?::boolean OR lower(actor_email) = lower(?)) RETURNING kind, direction, summary, actor_email",
  ).bind(id, manager, actor.email).first<{ kind: string; direction: string; summary: string; actor_email: string }>();
  if (!removed) {
    const exists = await database().prepare("SELECT 1 AS found FROM contact_log WHERE id = ?").bind(id).first<{ found: number }>();
    throw exists ? new AppError("Only the person who wrote it, or a manager, can remove it.", 403) : new AppError("That note was not found.", 404);
  }
  await audit({ actorEmail: actor.email, userId: actor.userId, ip: actor.ip, action: "contact_log_removed", entity: "contact_log", subjectId: id, before: removed });
}
