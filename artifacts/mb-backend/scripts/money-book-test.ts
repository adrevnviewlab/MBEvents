process.env.DATABASE_URL = "pglite:memory";
process.env.MB_ADMIN_EMAIL = "owner@money.test";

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
const { toCsv, parseCsv, csvLimits } = await import("../lib/csv.ts");
const money = await import("../lib/money-book.ts");
const { isDay, periodOrYear } = await import("../lib/office-input.ts");

const db = getDatabase();
if (!db) throw new Error("database did not open");
const actor = { email: "owner@money.test", userId: null, role: "manager" as const };
const range = { from: "2025-01-01", to: "2025-12-31" };

// ---------- Spreadsheet files ----------

const risky = toCsv(["Name"], [["=HYPERLINK(\"http://x\")"], ["+1 555 0100"], ["@SUM(A1)"], ["Smith, \"Jo\""], ["-12.50"]]);
check("formula cells are written as text", risky.includes("'=HYPERLINK") && risky.includes("'@SUM"));
check("phone numbers and amounts are left alone", risky.includes("\r\n+1 555 0100\r\n") && risky.includes("\r\n-12.50\r\n"));
const back = parseCsv(risky);
check("a file goes out and comes back the same", back.rows[0][0] === "=HYPERLINK(\"http://x\")" && back.rows[3][0] === "Smith, \"Jo\"", JSON.stringify(back.rows));
const semi = parseCsv("\uFEFFName;Note\r\n\r\nAda;\"line one\nline two\"\r\n");
check("semicolons, blank lines, and line breaks in quotes are read", semi.rows.length === 1 && semi.rows[0][1] === "line one\nline two");
check("an unclosed quote is refused", await refused(() => parseCsv("Name\n\"Ada"), 400));
check("an empty file is refused", await refused(() => parseCsv("  \n"), 400));
check("a file with only column names is refused", await refused(() => parseCsv("Name,Email\n"), 400));
check("too many rows are refused", await refused(() => parseCsv(`Name\n${"a\n".repeat(csvLimits.rows + 1)}`), 413));

// ---------- Dates ----------

check("impossible dates are not dates", !isDay("2025-02-30") && !isDay("2025-2-3") && isDay("2024-02-29"));
check("one blank side of a range fills in the year", (await periodOrYear("2024-03-01", "2024-06-30")).from === "2024-03-01" && (await periodOrYear(null, "2020-05-05")).from === "2020-01-01");
check("a backwards range is refused", await refused(() => periodOrYear("2025-05-01", "2025-04-01"), 400));

// ---------- Expenses, income, trips ----------

const empty = await money.moneyBook("manager", range);
check("nothing is made up before anything is entered", empty.totals.inCents === 0 && empty.totals.outCents === 0 && !empty.expenses.length && empty.lastRateMills === null);

const expense = { spentOn: "2025-03-10", label: "Speaker repair", category: "repairs", amountCents: 24000, payee: "Shop" };
const expenseId = await money.saveExpense(actor, expense);
await money.saveIncome(actor, { receivedOn: "2025-04-02", label: "Rented out uplights", amountCents: 15000 });
check("an expense needs an amount", await refused(() => money.saveExpense(actor, { ...expense, amountCents: 0 }), 400));
check("an expense needs a real type", await refused(() => money.saveExpense(actor, { ...expense, category: "snacks" }), 400));
check("an expense needs a real day", await refused(() => money.saveExpense(actor, { ...expense, spentOn: "2025-13-01" }), 400));
check("an expense needs a name", await refused(() => money.saveExpense(actor, { ...expense, label: "  " }), 400));
await money.saveExpense(actor, { ...expense, id: expenseId, amountCents: 25000 });
const edited = await money.moneyBook("manager", range);
check("an expense can be corrected without doubling it", edited.expenses.length === 1 && edited.totals.officeExpensesCents === 25000);
check("editing a missing expense says so", await refused(() => money.saveExpense(actor, { ...expense, id: crypto.randomUUID() }), 404));

await money.saveTrip(actor, { drivenOn: "2025-03-11", toPlace: "Venue", miles: 12.5, rateMills: 670 });
await money.saveTrip(actor, { drivenOn: "2025-03-12", toPlace: "Shop", miles: 4 });
const trips = await money.moneyBook("manager", range);
check("miles are worth miles times the rate", trips.trips.find((trip) => trip.miles === 12.5)?.valueCents === 838, JSON.stringify(trips.trips));
check("a trip with no rate has no made-up value", trips.mileage.miles === 16.5 && trips.mileage.valueCents === 838 && trips.mileage.tripsWithoutRate === 1);
check("mileage stays out of the money totals", trips.totals.outCents === 25000);
check("a trip needs miles", await refused(() => money.saveTrip(actor, { drivenOn: "2025-03-12", toPlace: "Shop", miles: 0 }), 400));
check("a trip can't point at a missing event", await refused(() => money.saveTrip(actor, { drivenOn: "2025-03-12", toPlace: "Shop", miles: 3, eventId: crypto.randomUUID() }), 404));

// ---------- Client payments and event costs join the same totals ----------

const customerId = await ensureCustomer({ name: "Money Client", email: "money@example.com" });
const eventId = crypto.randomUUID();
await createEventRecord({ id: eventId, customerId, name: "Gala", eventType: "Gala", eventDate: "2025-04-12", startTime: "18:00", endTime: "23:00" });
const paymentId = crypto.randomUUID();
await db.prepare("INSERT INTO payments (id, event_id, label, amount_cents, status, paid_at) VALUES (?, ?, 'Deposit', 100000, 'paid', '2025-04-01T16:00:00Z')").bind(paymentId, eventId).run();
await db.prepare("INSERT INTO payments (id, event_id, label, amount_cents, status) VALUES (?, ?, 'Balance', 50000, 'due')").bind(crypto.randomUUID(), eventId).run();
await db.prepare("INSERT INTO payment_adjustments (id, event_id, payment_id, kind, amount_cents, created_at) VALUES (?, ?, ?, 'refund', 20000, '2025-05-01T16:00:00Z')").bind(crypto.randomUUID(), eventId, paymentId).run();
await db.prepare("INSERT INTO payment_adjustments (id, event_id, kind, amount_cents, created_at) VALUES (?, ?, 'cancellation', 7000, '2025-05-02T16:00:00Z')").bind(crypto.randomUUID(), eventId).run();
await db.prepare("INSERT INTO event_costs (id, event_id, label, category, amount_cents, source_kind) VALUES (?, ?, 'Florist', 'other', 30000, 'manual')").bind(crypto.randomUUID(), eventId).run();
await db.prepare("INSERT INTO event_costs (id, event_id, label, category, amount_cents, source_kind) VALUES (?, ?, 'DJ', 'other', 40000, 'staff_payout')").bind(crypto.randomUUID(), eventId).run();

const full = await money.moneyBook("manager", range);
check("only paid client payments count as money in", full.totals.clientPaymentsCents === 100000);
check("refunds come off, credits on the bill do not", full.totals.refundsCents === 20000 && full.totals.inCents === 95000);
check("event costs count, copied staff payouts do not", full.totals.eventCostsCents === 30000 && full.totals.outCents === 55000);
check("what is left is in minus out", full.totals.leftCents === 40000);
check("months add up to the totals", full.months.reduce((sum, month) => sum + month.inCents - month.outCents, 0) === 40000, JSON.stringify(full.months));
check("another period stays empty", (await money.moneyBook("manager", { from: "2024-01-01", to: "2024-12-31" })).totals.inCents === 0);

// ---------- Receipts ----------

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
await money.attachReceipt(actor, expenseId, { bytes: png, filename: "receipt.png", contentType: "image/png" });
const receipt = await money.readReceipt("manager", expenseId);
check("a receipt photo is saved and opens again", receipt.bytes.length === png.length && receipt.filename === "receipt.png");
check("a web page is not a receipt", await refused(() => money.attachReceipt(actor, expenseId, { bytes: png, filename: "x.html", contentType: "text/html" }), 400));
check("no receipt gives a clear answer", await refused(() => money.readReceipt("manager", crypto.randomUUID()), 404));

// ---------- Downloads, roles, removal ----------

const csv = await money.moneyCsv("manager", "expense", range);
check("expenses download as a spreadsheet", csv.includes("Speaker repair") && csv.includes("250.00") && csv.includes(",yes,"), csv);
check("trips download with their value", (await money.moneyCsv("manager", "trip", range)).includes("12.5,67,8.38"));
check("an unknown download is refused", await refused(() => money.moneyCsv("manager", "everything", range), 400));

check("sales can look at the money book", (await money.moneyBook("sales", range)).canWrite === false);
check("sales can't write in it", await refused(() => money.saveExpense({ ...actor, role: "sales" }, expense), 403));
check("coordinators can't write in it", await refused(() => money.saveIncome({ ...actor, role: "coordinator" }, { receivedOn: "2025-04-02", label: "x", amountCents: 100 }), 403));
check("staff can't open it", await refused(() => money.moneyBook("staff", range), 403));

await money.removeMoneyRow(actor, "expense", expenseId);
check("a removed row is gone", (await money.moneyBook("manager", range)).totals.officeExpensesCents === 0);
check("removing it twice says it's gone", await refused(() => money.removeMoneyRow(actor, "expense", expenseId), 404));
const kept = await db.prepare("SELECT before_value::text AS before FROM admin_audit WHERE action = 'office_expenses_deleted' AND subject_id = ?").bind(expenseId).first<{ before: string }>();
check("the history keeps what was removed", String(kept?.before ?? "").includes("Speaker repair"));

const failed = results.filter((result) => !result.pass);
for (const result of results) console.log(`${result.pass ? "PASS" : "FAIL"}  ${result.name}${result.pass || !result.detail ? "" : ` :: ${result.detail}`}`);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
