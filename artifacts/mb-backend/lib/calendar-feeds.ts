import { audit } from "@/lib/audit";
import { can, isRole } from "@/lib/authz";
import { ownerAccountEmail } from "@/lib/business-settings";
import { AppError } from "@/lib/errors";
import { icsCalendar } from "@/lib/ics";
import { assertOffice, database, type OfficeActor } from "@/lib/office-input";
import { sha256 } from "@/lib/planner";

// Private links that a phone or computer calendar reads by itself. The link is the key, so only its hash
// is stored, it is shown one time, and it stops working when the login is turned off or loses access.

export type FeedScope = "office" | "staff";
export type FeedStatus = { on: boolean; madeAt: string | null; lastReadAt: string | null };

const TOKEN = /^[0-9a-f]{64}$/;

async function ownerRole(email: string) {
  if (email && email === ownerAccountEmail()) return "admin" as const;
  const user = await database().prepare("SELECT role FROM users WHERE email = ? AND disabled_at IS NULL").bind(email).first<{ role: string }>();
  return user && isRole(user.role) ? user.role : null;
}

async function mayRead(scope: FeedScope, email: string, staffId: string | null) {
  const role = await ownerRole(email);
  if (!role) return false;
  if (scope === "office") return can(role, "office.access") && can(role, "events.read");
  if (!can(role, "events.read") || !staffId) return false;
  return !!(await database().prepare(
    "SELECT s.id FROM staff s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.active AND u.email = ? AND u.disabled_at IS NULL",
  ).bind(staffId, email).first());
}

export async function feedStatus(scope: FeedScope, email: string): Promise<FeedStatus> {
  const row = await database().prepare("SELECT created_at, last_read_at FROM calendar_feeds WHERE scope = ? AND owner_email = ? AND revoked_at IS NULL")
    .bind(scope, email.toLowerCase()).first<{ created_at: string; last_read_at: string | null }>();
  return { on: !!row, madeAt: row?.created_at ?? null, lastReadAt: row?.last_read_at ?? null };
}

/** Makes a new link and turns the old one off. Returns the only copy of the link's key. */
export async function makeFeed(actor: OfficeActor, scope: FeedScope, staffId: string | null) {
  if (scope === "office") assertOffice(actor.role, "events.read");
  const email = actor.email.toLowerCase();
  if (!(await mayRead(scope, email, staffId))) throw new AppError("This login can't make a calendar link.", 403);
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const id = crypto.randomUUID();
  const db = database();
  await db.batch([
    db.prepare("UPDATE calendar_feeds SET revoked_at = now() WHERE scope = ? AND owner_email = ? AND revoked_at IS NULL").bind(scope, email),
    db.prepare("INSERT INTO calendar_feeds (id, scope, owner_email, staff_id, token_hash) VALUES (?, ?, ?, ?, ?)").bind(id, scope, email, scope === "staff" ? staffId : null, await sha256(token)),
  ]);
  await audit({ actorEmail: actor.email, userId: actor.userId, ip: actor.ip, action: "calendar_link_made", entity: "calendar_feeds", subjectId: id, after: { scope } });
  return token;
}

export async function stopFeed(actor: OfficeActor, scope: FeedScope) {
  const row = await database().prepare("UPDATE calendar_feeds SET revoked_at = now() WHERE scope = ? AND owner_email = ? AND revoked_at IS NULL RETURNING id")
    .bind(scope, actor.email.toLowerCase()).first<{ id: string }>();
  if (row) await audit({ actorEmail: actor.email, userId: actor.userId, ip: actor.ip, action: "calendar_link_stopped", entity: "calendar_feeds", subjectId: row.id, after: { scope } });
}

type FeedEvent = {
  id: string; name: string; event_type: string; event_date: string; starts_at: string | null; ends_at: string | null; updated_at: string;
  venue: string; address: string; location: string; status: string; role_label: string; call_time: string; answer: string;
};

/** The calendar file for a link, or null when the link is wrong, replaced, or its login lost access. */
export async function readFeed(token: string): Promise<string | null> {
  if (!TOKEN.test(token)) return null;
  const feed = await database().prepare("SELECT id, scope, owner_email, staff_id FROM calendar_feeds WHERE token_hash = ? AND revoked_at IS NULL")
    .bind(await sha256(token)).first<{ id: string; scope: FeedScope; owner_email: string; staff_id: string | null }>();
  if (!feed || !(await mayRead(feed.scope, feed.owner_email, feed.staff_id))) return null;
  const mine = feed.scope === "staff" ? feed.staff_id : null;
  const rows = await database().prepare(
    `SELECT e.id, e.name, e.event_type, e.event_date::text AS event_date, e.starts_at, e.ends_at, e.updated_at, e.location, b.status,
            coalesce(v.name, '') AS venue, coalesce(v.address, '') AS address,
            coalesce(a.role_label, '') AS role_label, coalesce(a.call_time, '') AS call_time, coalesce(a.status, '') AS answer
     FROM events e
     JOIN bookings b ON b.event_id = e.id
     LEFT JOIN venues v ON v.id = e.venue_id
     LEFT JOIN LATERAL (
       SELECT role_label, call_time, status FROM assignments
       WHERE event_id = e.id AND staff_id = ?::uuid AND status <> 'declined' ORDER BY created_at LIMIT 1
     ) a ON true
     WHERE e.event_date BETWEEN CURRENT_DATE - 90 AND CURRENT_DATE + 1095
       AND e.status <> 'cancelled' AND b.status <> 'canceled'
       AND NOT (b.status = 'tentative' AND b.hold_until IS NOT NULL AND b.hold_until <= now())
       AND (?::uuid IS NULL OR a.status IS NOT NULL)
     ORDER BY e.event_date, e.name LIMIT 2000`,
  ).bind(mine, mine).all<FeedEvent>();
  await database().prepare("UPDATE calendar_feeds SET last_read_at = now() WHERE id = ?").bind(feed.id).run();
  return icsCalendar(mine ? "My MB events" : "MB Events", rows.results.map((row) => {
    const tentative = mine ? row.answer !== "confirmed" : row.status === "tentative";
    return {
      uid: `${row.id}@mbevents`,
      day: row.event_date,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      title: `${mine && tentative ? "Please answer: " : tentative ? "Hold: " : ""}${row.name || row.event_type || "Event"}`,
      location: [row.venue, row.address].filter(Boolean).join(", ") || row.location,
      notes: [row.event_type, row.role_label && `Your role: ${row.role_label}`, row.call_time && `Call time: ${row.call_time}`].filter(Boolean).join("\n"),
      tentative,
      updatedAt: row.updated_at,
    };
  }));
}
