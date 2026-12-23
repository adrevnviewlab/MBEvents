process.env.DATABASE_URL = "pglite:memory";
process.env.MB_ADMIN_EMAIL = "owner@pay.test";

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
const { createAssignment, staffBrief } = await import("../lib/operations.ts");
const { moneyBook } = await import("../lib/money-book.ts");
const pay = await import("../lib/payroll.ts");

const db = getDatabase();
if (!db) throw new Error("database did not open");
const boss = { email: "owner@pay.test", userId: null, role: "admin" as const };
const djActor = { email: "dj@pay.test", userId: crypto.randomUUID(), role: "staff" as const };

const djId = crypto.randomUUID();
const otherId = crypto.randomUUID();
await db.prepare("INSERT INTO users (id, email, name, password_hash, role) VALUES (?, 'dj@pay.test', 'Dee Jay', 'x', 'staff')").bind(djActor.userId).run();
await db.prepare("INSERT INTO staff (id, user_id, name) VALUES (?, ?, 'Dee Jay')").bind(djId, djActor.userId).run();
await db.prepare("INSERT INTO staff (id, name) VALUES (?, 'Mo Other')").bind(otherId).run();

const customerId = await ensureCustomer({ name: "Pay Client", email: "payclient@example.com" });
async function event(name: string, day: string) {
  const id = crypto.randomUUID();
  await createEventRecord({ id, customerId, name, eventType: "Party", eventDate: day, startTime: "18:00", endTime: "23:00" });
  return id;
}
const past = await event("Past party", "2025-03-01");
const future = await event("Future party", "2037-03-01");
const unpriced = await event("Unpriced party", "2025-03-08");
const called = await event("Called off", "2025-03-15");

async function assign(eventId: string, payoutCents: number | null) {
  await createAssignment({ actorRole: "admin", eventId, staffId: djId, roleLabel: "DJ", payoutCents });
  const row = await db!.prepare("SELECT id FROM assignments WHERE event_id = ? AND staff_id = ?").bind(eventId, djId).first<{ id: string }>();
  return row!.id;
}
const pastJob = await assign(past, 40000);
await assign(future, 50000);
const unpricedJob = await assign(unpriced, null);
await assign(called, 99900);
await db.prepare("UPDATE events SET status = 'cancelled' WHERE id = ?").bind(called).run();

const person = async () => (await pay.payrollDesk("admin")).people.find((item) => item.id === djId)!;

// ---------- What is owed ----------

let dj = await person();
check("a past event with pay set is owed", dj.owed.length === 1 && dj.owedCents === 40000, JSON.stringify(dj.owed));
check("a future event is coming up, not owed", dj.comingUp.length === 1 && dj.comingUp[0].amountCents === 50000);
check("an event with no pay is flagged, not guessed", dj.noPaySet.length === 1 && dj.noPaySet[0].id === unpricedJob);
check("a cancelled event is not owed", !JSON.stringify(dj).includes("Called off"));

await pay.setEventPay(boss, unpricedJob, 30000);
dj = await person();
check("setting the pay makes it owed", dj.owedCents === 70000 && !dj.noPaySet.length);
check("negative pay is refused", await refused(() => pay.setEventPay(boss, unpricedJob, -1), 400));

// ---------- Hours ----------

const hoursId = await pay.sendOwnHours(djActor, djId, { workedOn: "2025-03-02", hours: 2.5, note: "Loaded the van", eventId: past });
check("sent hours are not owed until approved", (await person()).owedCents === 70000 && (await pay.payrollDesk("admin")).waiting.length === 1);
check("hours on an event they didn't work are refused", await refused(() => pay.sendOwnHours(djActor, otherId, { workedOn: "2025-03-02", hours: 1, eventId: past }), 404));
check("hours in the future are refused", await refused(() => pay.sendOwnHours(djActor, djId, { workedOn: "2037-03-02", hours: 1 }), 400));
check("more than 24 hours on one day is refused", await refused(() => pay.sendOwnHours(djActor, djId, { workedOn: "2025-03-02", hours: 22 }), 400));
check("approving needs a rate", await refused(() => pay.decideHours(boss, hoursId, "approve", null), 400));
await pay.decideHours(boss, hoursId, "approve", 2025);
dj = await person();
const hoursLine = dj.owed.find((line) => line.kind === "hours");
check("approved hours are owed at hours times rate", hoursLine?.amountCents === 5063, JSON.stringify(hoursLine));
check("hours can't be answered twice", await refused(() => pay.decideHours(boss, hoursId, "decline"), 409));
check("the desk says when the event already has set pay", (await pay.payrollDesk("admin")).recentHours.find((row) => row.id === hoursId)?.eventHasSetPay === true);
check("answered hours can't be removed by staff", await refused(() => pay.removeOwnHours(djActor, djId, hoursId), 409));

const mistake = await pay.sendOwnHours(djActor, djId, { workedOn: "2025-03-03", hours: 1 });
check("one person can't remove another person's hours", await refused(() => pay.removeOwnHours(djActor, otherId, mistake), 409));
await pay.removeOwnHours(djActor, djId, mistake);
check("waiting hours can be taken back", (await pay.payrollDesk("admin")).waiting.length === 0);

const declined = await pay.sendOwnHours(djActor, djId, { workedOn: "2025-03-04", hours: 3 });
await pay.decideHours(boss, declined, "decline");
check("declined hours are never owed", (await person()).owedCents === 75063);
const addedId = await pay.addHours(boss, otherId, { workedOn: "2025-03-05", hours: 4, rateCents: 2000 });
check("the office can add agreed hours", (await pay.payrollDesk("admin")).people.find((item) => item.id === otherId)?.owedCents === 8000);

// ---------- Paying ----------

const payInput = {
  staffId: djId, paidOn: "2025-03-20", method: "Check", reference: "1042", assignmentIds: [pastJob], hoursIds: [hoursId],
  extras: [{ label: "Parking", amountCents: 1000 }, { label: "Advance paid back", amountCents: -5000 }], expectedTotalCents: 41063,
};
check("a total that doesn't match what was on screen is refused", await refused(() => pay.recordPayment(boss, { ...payInput, expectedTotalCents: 41000 }), 409));
check("someone else's hours can't be added", await refused(() => pay.recordPayment(boss, { ...payInput, hoursIds: [addedId] }), 409));
check("a payment needs at least one line", await refused(() => pay.recordPayment(boss, { ...payInput, assignmentIds: [], hoursIds: [], extras: [], expectedTotalCents: 0 }), 400));
check("a total below zero is refused", await refused(() => pay.recordPayment(boss, { ...payInput, assignmentIds: [], hoursIds: [], extras: [{ label: "x", amountCents: -100 }], expectedTotalCents: -100 }), 400));
check("a refused payment leaves nothing behind", (await pay.payrollDesk("admin")).payments.length === 0);

const attempts = await Promise.allSettled([pay.recordPayment(boss, payInput), pay.recordPayment(boss, payInput)]);
const saved = attempts.filter((attempt) => attempt.status === "fulfilled");
check("two saves at once pay one time", saved.length === 1 && (await pay.payrollDesk("admin")).payments.length === 1, JSON.stringify(attempts.map((a) => a.status)));
const paymentId = (saved[0] as PromiseFulfilledResult<string>).value;
dj = await person();
check("paid things leave the owed list", dj.owedCents === 30000 && dj.owed.length === 1);
const record = (await pay.payrollDesk("admin")).payments[0];
check("the payment keeps its lines", record.totalCents === 41063 && record.lines.length === 4 && record.reference === "1042");
check("a paid event's pay is locked", await refused(() => pay.setEventPay(boss, pastJob, 1), 409));
const book = await moneyBook("admin", { from: "2025-03-01", to: "2025-03-31" });
check("staff pay shows in the money book on the day paid", book.totals.staffPayCents === 41063);
const csv = await pay.paymentsCsv("admin", { from: "2025-01-01", to: "2025-12-31" });
check("pay downloads line by line", csv.includes("Dee Jay") && csv.includes("400.00") && csv.includes("-50.00"), csv);

// ---------- Staff view ----------

let own = await pay.ownPay(djId);
check("staff don't see amounts unless the office turns it on", !own.visible && !own.paid.length && !own.owed.length && own.hours.every((row) => row.payCents === null));
check("the staff brief still carries no money", !/cents|payout/i.test(JSON.stringify(await staffBrief(djActor.userId))));
check("managers can't change that switch", await refused(() => pay.setStaffSeeOwnPay({ ...boss, role: "manager" }, true), 403));
await pay.setStaffSeeOwnPay(boss, true);
own = await pay.ownPay(djId);
check("when it's on, staff see their own pay", own.visible && own.paid[0]?.totalCents === 41063 && own.owed[0]?.amountCents === 30000);
check("and nobody else's", !JSON.stringify(own).includes("Mo Other") && !(await pay.ownPay(otherId)).paid.length);

// ---------- Cancelling a payment ----------

check("cancelling needs a reason", await refused(() => pay.voidPayment(boss, paymentId, " "), 400));
await pay.voidPayment(boss, paymentId, "Check never sent");
dj = await person();
check("cancelling puts everything back on the owed list", dj.owedCents === 75063, String(dj.owedCents));
check("a cancelled payment stays in the history", (await pay.payrollDesk("admin")).payments[0].voidReason === "Check never sent");
check("a cancelled payment leaves the money book", (await moneyBook("admin", { from: "2025-03-01", to: "2025-03-31" })).totals.staffPayCents === 0);
check("it can't be cancelled twice", await refused(() => pay.voidPayment(boss, paymentId, "again"), 404));
await pay.recordPayment(boss, { ...payInput, extras: [], expectedTotalCents: 45063 });
check("and it can be paid again after that", (await person()).owedCents === 30000);

// ---------- Roles ----------

check("sales can't see pay", await refused(() => pay.payrollDesk("sales"), 403));
check("staff can't open the pay desk", await refused(() => pay.payrollDesk("staff"), 403));
check("coordinators can look but not pay", (await pay.payrollDesk("coordinator")).canWrite === false
  && await refused(() => pay.recordPayment({ ...boss, role: "coordinator" }, payInput), 403));
const trail = await db.prepare("SELECT count(*)::int AS n FROM admin_audit WHERE action IN ('staff_payment_recorded', 'staff_payment_voided', 'work_hours_approved', 'event_pay_set')").first<{ n: number }>();
check("every pay change is in the history", trail?.n === 5, String(trail?.n));

const failed = results.filter((result) => !result.pass);
for (const result of results) console.log(`${result.pass ? "PASS" : "FAIL"}  ${result.name}${result.pass || !result.detail ? "" : ` :: ${result.detail}`}`);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
