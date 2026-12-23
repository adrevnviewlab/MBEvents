import { audit } from "@/lib/audit";
import { can, type Role } from "@/lib/authz";
import { businessTimezoneOrDefault } from "@/lib/business-settings";
import { AppError } from "@/lib/errors";
import { assertOffice, clip, database, officeToday, requireDay, requireId, type OfficeActor } from "@/lib/office-input";

// Time off that the office approves, and news for the whole crew. Approving a request writes a normal
// staff block, so the scheduling guard that already stops double-booking does the rest.

export type TimeOff = {
  id: string;
  staffId: string;
  staffName: string;
  startsOn: string;
  endsOn: string;
  reason: string;
  status: "waiting" | "approved" | "declined" | "withdrawn";
  /** Approved, then the blocked days were opened again from the roster. */
  reopened: boolean;
  officeNote: string;
  decidedBy: string;
  clashes: { eventId: string; name: string; date: string | null }[];
};

async function record(actor: OfficeActor, action: string, entity: string, subjectId: string, before: unknown, after: unknown) {
  await audit({ actorEmail: actor.email, userId: actor.userId, ip: actor.ip, action, entity, subjectId, before, after });
}

// Events the person is already on during those days, in the business timezone.
const clashSql = `
  SELECT coalesce(jsonb_agg(jsonb_build_object('eventId', e.id, 'name', e.name, 'date', e.event_date) ORDER BY e.event_date), '[]'::jsonb)
  FROM assignments a JOIN events e ON e.id = a.event_id
  WHERE a.staff_id = r.staff_id AND a.status <> 'declined' AND e.status <> 'cancelled'
    AND ((e.event_date BETWEEN r.starts_on AND r.ends_on)
      OR (e.starts_at < ((r.ends_on + 1)::timestamp AT TIME ZONE ?) AND e.ends_at > (r.starts_on::timestamp AT TIME ZONE ?)))`;

async function requests(where: string, args: unknown[]): Promise<TimeOff[]> {
  const zone = await businessTimezoneOrDefault();
  const rows = await database().prepare(
    `SELECT r.id, r.staff_id, s.name AS staff_name, r.starts_on::text AS starts_on, r.ends_on::text AS ends_on, r.reason, r.status, r.office_note,
            r.decided_by, r.block_id, (${clashSql})::text AS clashes
     FROM time_off_requests r JOIN staff s ON s.id = r.staff_id ${where}`,
  ).bind(zone, zone, ...args).all<{
    id: string; staff_id: string; staff_name: string; starts_on: string; ends_on: string; reason: string; status: TimeOff["status"];
    office_note: string; decided_by: string; block_id: string | null; clashes: string;
  }>();
  return rows.results.map((row) => ({
    id: row.id, staffId: row.staff_id, staffName: row.staff_name, startsOn: row.starts_on, endsOn: row.ends_on, reason: row.reason, status: row.status,
    reopened: row.status === "approved" && !row.block_id, officeNote: row.office_note, decidedBy: row.decided_by,
    clashes: JSON.parse(row.clashes) as TimeOff["clashes"],
  }));
}

export async function timeOffDesk(role: Role) {
  assertOffice(role, "assignments.read");
  const [waiting, answered] = await Promise.all([
    requests("WHERE r.status = 'waiting' ORDER BY r.starts_on, r.created_at", []),
    requests("WHERE r.status <> 'waiting' ORDER BY r.starts_on DESC, r.created_at DESC LIMIT 60", []),
  ]);
  return { waiting, answered, canWrite: can(role, "assignments.write") };
}

export async function ownTimeOff(staffId: string) {
  const rows = await requests("WHERE r.staff_id = ? ORDER BY r.starts_on DESC, r.created_at DESC LIMIT 40", [staffId]);
  return rows.map(({ id, startsOn, endsOn, reason, status, reopened, officeNote }) => ({ id, startsOn, endsOn, reason, status, reopened, officeNote }));
}

export async function askTimeOff(actor: OfficeActor, staffId: string, input: { startsOn: string; endsOn?: string; reason?: string }) {
  const startsOn = requireDay(input.startsOn, "the first day off");
  const endsOn = input.endsOn ? requireDay(input.endsOn, "the last day off") : startsOn;
  if (endsOn < startsOn) throw new AppError("The last day must be on or after the first day.", 400);
  if (startsOn < (await officeToday())) throw new AppError("Choose a day that hasn't passed.", 400);
  if ((Date.parse(endsOn) - Date.parse(startsOn)) / 864e5 > 366) throw new AppError("Ask for one year or less at a time.", 400);
  const overlap = await database().prepare(
    "SELECT id FROM time_off_requests WHERE staff_id = ? AND status = 'waiting' AND starts_on <= ?::date AND ends_on >= ?::date",
  ).bind(staffId, endsOn, startsOn).first();
  if (overlap) throw new AppError("You already asked for some of those days.", 409);
  const id = crypto.randomUUID();
  await database().prepare("INSERT INTO time_off_requests (id, staff_id, starts_on, ends_on, reason) VALUES (?, ?, ?::date, ?::date, ?)")
    .bind(id, staffId, startsOn, endsOn, clip(input.reason, 500)).run();
  await record(actor, "time_off_asked", "time_off_requests", id, undefined, { staffId, startsOn, endsOn });
  return id;
}

export async function decideTimeOff(actor: OfficeActor, rawId: string, input: { decision: "approve" | "decline"; note?: string; evenWithEvents?: boolean }) {
  assertOffice(actor.role, "assignments.write");
  const id = requireId(rawId, "That request");
  const [request] = await requests("WHERE r.id = ?", [id]);
  if (!request) throw new AppError("That request was not found.", 404);
  const answered = new AppError("That request was already answered. Refresh the page.", 409);
  if (request.status !== "waiting") throw answered;
  const note = clip(input.note, 500);
  if (input.decision === "decline") {
    const saved = await database().prepare("UPDATE time_off_requests SET status = 'declined', office_note = ?, decided_by = ?, decided_at = now() WHERE id = ? AND status = 'waiting' RETURNING id")
      .bind(note, actor.email, id).first();
    if (!saved) throw answered;
  } else {
    if (request.clashes.length && !input.evenWithEvents) {
      throw new AppError(`${request.staffName} is already on ${request.clashes.length === 1 ? "an event" : `${request.clashes.length} events`} in those days. Move them off first, or approve anyway.`, 409);
    }
    const zone = await businessTimezoneOrDefault();
    const blockId = crypto.randomUUID();
    const db = database();
    // Lock the request, write the block, then link it. Two approvals at once make one block.
    const [, saved] = await db.batch([
      db.prepare(
        `INSERT INTO staff_blocks (id, staff_id, starts_at, ends_at, note)
         SELECT ?::uuid, r.staff_id, r.starts_on::timestamp AT TIME ZONE ?, (r.ends_on + 1)::timestamp AT TIME ZONE ?, 'Time off'
         FROM (SELECT * FROM time_off_requests WHERE id = ? AND status = 'waiting' FOR UPDATE) r`,
      ).bind(blockId, zone, zone, id),
      db.prepare(
        `UPDATE time_off_requests SET status = 'approved', office_note = ?, decided_by = ?, decided_at = now(), block_id = ?
         WHERE id = ? AND status = 'waiting' RETURNING id`,
      ).bind(note, actor.email, blockId, id),
    ]);
    if (!saved.results.length) throw answered;
  }
  await record(actor, `time_off_${input.decision === "approve" ? "approved" : "declined"}`, "time_off_requests", id, undefined, { note, clashes: request.clashes.length });
}

/** Takes a request back and opens the days again. Staff do this for their own; the office can do it for anyone. */
export async function withdrawTimeOff(actor: OfficeActor, rawId: string, ownStaffId: string | null) {
  if (!ownStaffId) assertOffice(actor.role, "assignments.write");
  const id = requireId(rawId, "That request");
  const row = await database().prepare(
    `WITH taken AS (
       UPDATE time_off_requests SET status = 'withdrawn' WHERE id = ? AND status IN ('waiting', 'approved') AND (?::uuid IS NULL OR staff_id = ?::uuid)
       RETURNING id, block_id
     ), opened AS (
       DELETE FROM staff_blocks WHERE id IN (SELECT block_id FROM taken) RETURNING id
     )
     SELECT (SELECT count(*)::int FROM taken) AS taken, (SELECT count(*)::int FROM opened) AS opened`,
  ).bind(id, ownStaffId, ownStaffId).first<{ taken: number; opened: number }>();
  if (!row?.taken) throw new AppError("That request was not found, or it is already closed.", 404);
  await record(actor, "time_off_withdrawn", "time_off_requests", id, undefined, { daysOpened: row.opened > 0 });
}

// ---------- News for the crew ----------

export type Announcement = { id: string; title: string; body: string; showUntil: string | null; postedAt: string; postedBy: string; live: boolean };

export async function announcements(role: Role) {
  assertOffice(role, "assignments.read");
  const today = await officeToday();
  const rows = await database().prepare(
    `SELECT id, title, body, show_until::text AS show_until, created_at, posted_by FROM staff_announcements
     WHERE removed_at IS NULL ORDER BY created_at DESC LIMIT 60`,
  ).all<{ id: string; title: string; body: string; show_until: string | null; created_at: string; posted_by: string }>();
  return {
    canWrite: can(role, "assignments.write"),
    items: rows.results.map((row): Announcement => ({
      id: row.id, title: row.title, body: row.body, showUntil: row.show_until, postedAt: row.created_at, postedBy: row.posted_by,
      live: !row.show_until || row.show_until >= today,
    })),
  };
}

export async function crewNews() {
  const rows = await database().prepare(
    `SELECT id, title, body, created_at FROM staff_announcements
     WHERE removed_at IS NULL AND (show_until IS NULL OR show_until >= ?::date) ORDER BY created_at DESC LIMIT 10`,
  ).bind(await officeToday()).all<{ id: string; title: string; body: string; created_at: string }>();
  return rows.results.map((row) => ({ id: row.id, title: row.title, body: row.body, postedAt: row.created_at }));
}

export async function postAnnouncement(actor: OfficeActor, input: { title: string; body?: string; showUntil?: string | null }) {
  assertOffice(actor.role, "assignments.write");
  const title = clip(input.title, 160);
  if (!title) throw new AppError("Give the news a short title.", 400);
  const showUntil = input.showUntil ? requireDay(input.showUntil, "a real last day") : null;
  if (showUntil && showUntil < (await officeToday())) throw new AppError("The last day to show it has already passed.", 400);
  const id = crypto.randomUUID();
  await database().prepare("INSERT INTO staff_announcements (id, title, body, show_until, posted_by) VALUES (?, ?, ?, ?::date, ?)")
    .bind(id, title, clip(input.body, 4000), showUntil, actor.email).run();
  await record(actor, "announcement_posted", "staff_announcements", id, undefined, { title, showUntil });
  return id;
}

export async function removeAnnouncement(actor: OfficeActor, rawId: string) {
  assertOffice(actor.role, "assignments.write");
  const id = requireId(rawId, "That news");
  const gone = await database().prepare("UPDATE staff_announcements SET removed_at = now() WHERE id = ? AND removed_at IS NULL RETURNING title").bind(id).first<{ title: string }>();
  if (!gone) throw new AppError("That news was not found.", 404);
  await record(actor, "announcement_removed", "staff_announcements", id, { title: gone.title }, undefined);
}
