process.env.DATABASE_URL = "pglite:memory";
process.env.MB_ADMIN_EMAIL = "owner@crew.test";

const results: { name: string; pass: boolean; detail?: string }[] = [];
const check = (name: string, pass: boolean, detail = "") => results.push({ name, pass, detail });

async function refused(run: () => unknown | Promise<unknown>, status?: number) {
  try {
    await run();
    return false;
  } catch (error) {
    return status === undefined || (error as { status?: number }).status === status;
  }
}

const { getDatabase } = await import("../lib/env.ts");
const { ensureCustomer, createEventRecord } = await import("../lib/records.ts");
const { createAssignment } = await import("../lib/operations.ts");
const off = await import("../lib/staff-requests.ts");
const feeds = await import("../lib/calendar-feeds.ts");
const { icsCalendar } = await import("../lib/ics.ts");

const db = getDatabase();
if (!db) throw new Error("database did not open");
const boss = { email: "owner@crew.test", userId: null, role: "admin" as const };
const dj = { email: "dj@crew.test", userId: crypto.randomUUID(), role: "staff" as const };
const djId = crypto.randomUUID();
const otherId = crypto.randomUUID();
await db.prepare("INSERT INTO users (id, email, name, password_hash, role) VALUES (?, ?, 'Dee', 'x', 'staff')").bind(dj.userId, dj.email).run();
await db.prepare("INSERT INTO staff (id, user_id, name) VALUES (?, ?, 'Dee')").bind(djId, dj.userId).run();
await db.prepare("INSERT INTO staff (id, name) VALUES (?, 'Mo')").bind(otherId).run();

const day = (offset: number) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const customerId = await ensureCustomer({ name: "Crew Client", email: "crewclient@example.com", phone: "+1 555 0100" });
async function event(name: string, eventDate: string) {
  const id = crypto.randomUUID();
  await createEventRecord({ id, customerId, name, eventType: "Wedding", eventDate, startTime: "18:00", endTime: "23:00" });
  return id;
}
const assign = (eventId: string, staffId: string) => createAssignment({ actorRole: "admin", eventId, staffId, roleLabel: "DJ", payoutCents: 77700 });
const blocks = async () => (await db.prepare("SELECT count(*)::int AS n FROM staff_blocks WHERE staff_id = ?").bind(djId).first<{ n: number }>())!.n;

// ---------- Time off ----------

const first = await off.askTimeOff(dj, djId, { startsOn: day(40), endsOn: day(42), reason: "Family" });
check("asking does not block the days yet", (await blocks()) === 0 && (await off.timeOffDesk("admin")).waiting.length === 1);
check("the same days can't be asked twice", await refused(() => off.askTimeOff(dj, djId, { startsOn: day(41) }), 409));
check("days in the past are refused", await refused(() => off.askTimeOff(dj, djId, { startsOn: day(-3) }), 400));
check("a backwards range is refused", await refused(() => off.askTimeOff(dj, djId, { startsOn: day(60), endsOn: day(59) }), 400));
check("staff can't approve", await refused(() => off.decideTimeOff(dj, first, { decision: "approve" }), 403));
check("sales can't approve", await refused(() => off.decideTimeOff({ ...boss, role: "sales" }, first, { decision: "approve" }), 403));

const both = await Promise.allSettled([off.decideTimeOff(boss, first, { decision: "approve" }), off.decideTimeOff(boss, first, { decision: "approve" })]);
check("two approvals at once make one block", both.filter((item) => item.status === "fulfilled").length === 1 && (await blocks()) === 1);
const during = await event("During time off", day(41));
check("approved days stop a new assignment", await refused(() => assign(during, djId)));
const after = await event("Day after", day(43));
await assign(after, djId);
check("the day after is free", true);
check("an answered request can't be answered again", await refused(() => off.decideTimeOff(boss, first, { decision: "decline" }), 409));

check("one person can't take back another's request", await refused(() => off.withdrawTimeOff(dj, first, otherId), 404));
await off.withdrawTimeOff(dj, first, djId);
check("taking it back opens the days", (await blocks()) === 0 && (await off.ownTimeOff(djId))[0].status === "withdrawn");
await assign(during, djId);
check("and the person can be booked again", true);

const clash = await off.askTimeOff(dj, djId, { startsOn: day(41), endsOn: day(43) });
const waiting = (await off.timeOffDesk("coordinator")).waiting[0];
check("the office sees which events clash", waiting.clashes.length === 2 && waiting.clashes.some((item) => item.name === "During time off"), JSON.stringify(waiting.clashes));
check("approving over a booked event needs a second yes", await refused(() => off.decideTimeOff(boss, clash, { decision: "approve" }), 409) && (await blocks()) === 0);
await off.decideTimeOff(boss, clash, { decision: "approve", evenWithEvents: true, note: "Mo will cover" });
check("the staff member sees the answer and the note", (await off.ownTimeOff(djId))[0].officeNote === "Mo will cover");
await db.prepare("DELETE FROM staff_blocks WHERE staff_id = ?").bind(djId).run();
check("days opened from the roster are shown as reopened", (await off.ownTimeOff(djId))[0].reopened);
const no = await off.askTimeOff(dj, djId, { startsOn: day(90) });
await off.decideTimeOff(boss, no, { decision: "decline", note: "Busy week" });
check("a no blocks nothing", (await blocks()) === 0 && (await off.ownTimeOff(djId))[0].status === "declined");
check("a declined request can't be taken back", await refused(() => off.withdrawTimeOff(dj, no, djId), 404));

// ---------- News ----------

check("news needs a title", await refused(() => off.postAnnouncement(boss, { title: " " }), 400));
check("staff can't post news", await refused(() => off.postAnnouncement(dj, { title: "Hi" }), 403));
const newsId = await off.postAnnouncement(boss, { title: "New polo shirts", body: "Pick yours up Friday.", showUntil: day(5) });
const old = await off.postAnnouncement(boss, { title: "Old news" });
await db.prepare("UPDATE staff_announcements SET show_until = ?::date WHERE id = ?").bind(day(-2), old).run();
check("the crew sees current news only", (await off.crewNews()).map((item) => item.title).join() === "New polo shirts");
check("the office still sees both", (await off.announcements("admin")).items.length === 2 && (await off.announcements("admin")).items.find((item) => item.id === old)?.live === false);
await off.removeAnnouncement(boss, newsId);
check("removed news is gone for everyone", (await off.crewNews()).length === 0 && await refused(() => off.removeAnnouncement(boss, newsId), 404));

// ---------- Calendar links ----------

const secret = await event("Someone else's job; big, \"loud\"", day(20));
await assign(secret, otherId);
const cancelled = await event("Called off", day(21));
await db.prepare("UPDATE events SET status = 'cancelled' WHERE id = ?").bind(cancelled).run();

const officeKey = await feeds.makeFeed(boss, "office", null);
const officeFile = await feeds.readFeed(officeKey) ?? "";
check("the office link has every live event", officeFile.includes("During time off") && officeFile.includes("Someone else's job\\; big\\,") && !officeFile.includes("Called off"));
check("no phone numbers or pay in the calendar", !officeFile.includes("0100") && !officeFile.includes("777"));
check("times are exact", /DTSTART:\d{8}T\d{6}Z/.test(officeFile) && officeFile.endsWith("END:VCALENDAR\r\n"));
check("every line fits the calendar limit", officeFile.split("\r\n").every((line) => new TextEncoder().encode(line).length <= 75));

const staffKey = await feeds.makeFeed(dj, "staff", djId);
const staffFile = await feeds.readFeed(staffKey) ?? "";
check("a staff link has only their own events", staffFile.includes("During time off") && !staffFile.includes("Someone else") && staffFile.includes("Your role: DJ"));
check("an unanswered job says so", staffFile.includes("Please answer: ") && staffFile.includes("STATUS:TENTATIVE"));
check("staff can't make an office link", await refused(() => feeds.makeFeed(dj, "office", null), 403));
check("staff can't make a link for someone else", await refused(() => feeds.makeFeed(dj, "staff", otherId), 403));
check("the key itself is not stored", !(await db.prepare("SELECT token_hash FROM calendar_feeds WHERE token_hash = ?").bind(staffKey).first()));
check("a made-up link gives nothing", (await feeds.readFeed("0".repeat(64))) === null && (await feeds.readFeed("nope")) === null);
const nextKey = await feeds.makeFeed(dj, "staff", djId);
check("a new link turns the old one off", (await feeds.readFeed(staffKey)) === null && (await feeds.readFeed(nextKey)) !== null);
check("the page can say when it was last read", !!(await feeds.feedStatus("staff", dj.email)).lastReadAt);
await db.prepare("UPDATE users SET disabled_at = now() WHERE id = ?").bind(dj.userId).run();
check("turning off the login turns off the link", (await feeds.readFeed(nextKey)) === null);
await feeds.stopFeed(boss, "office");
check("the office can turn its link off", (await feeds.readFeed(officeKey)) === null && !(await feeds.feedStatus("office", boss.email)).on);

const allDay = icsCalendar("x", [{ uid: "1", day: "2026-12-31", startsAt: null, endsAt: null, title: "é".repeat(80), location: "", notes: "a\nb", tentative: false, updatedAt: "2026-01-01T00:00:00Z" }]);
check("an event with no times is an all-day event", allDay.includes("DTSTART;VALUE=DATE:20261231") && allDay.includes("DTEND;VALUE=DATE:20270101") && allDay.includes("a\\nb"));
check("long accented titles survive folding", allDay.replaceAll("\r\n ", "").includes("é".repeat(80)));

const failed = results.filter((result) => !result.pass);
for (const result of results) console.log(`${result.pass ? "PASS" : "FAIL"}  ${result.name}${result.pass || !result.detail ? "" : ` :: ${result.detail}`}`);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
