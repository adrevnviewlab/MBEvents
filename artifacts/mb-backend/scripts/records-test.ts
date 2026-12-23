process.env.DATABASE_URL = "pglite:memory";
process.env.MB_ADMIN_EMAIL = "owner@records.test";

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
const customers = await import("../lib/customers.ts");
const { mergeLeads } = await import("../lib/crm.ts");
const { contactDesk, addContact, removeContact } = await import("../lib/contact-log.ts");
const { templateDesk, saveTemplate, unknownTags } = await import("../lib/document-templates.ts");
const { reviewDesk } = await import("../lib/reviews.ts");
const data = await import("../lib/office-data.ts");
const { parseCsv, toCsv, csvLimits } = await import("../lib/csv.ts");
const { mergeTags, fillMergeTags, newAdminData, newPlannerData, documentTemplates } = await import("../lib/planner.ts");

const db = getDatabase();
if (!db) throw new Error("database did not open");
const boss = { email: "owner@records.test", userId: null, role: "admin" as const };
const sales = { ...boss, email: "sales@records.test", role: "sales" as const };
const coordinator = { ...boss, email: "coord@records.test", role: "coordinator" as const };
const crew = { ...boss, email: "crew@records.test", role: "staff" as const };
const count = async (sql: string, ...args: unknown[]) => (await db.prepare(sql).bind(...args).first<{ n: number }>())!.n;
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const shift = (offset: number) => new Date(Date.parse(`${today}T00:00:00Z`) + offset * 864e5).toISOString().slice(0, 10);

// ---------- Birthdays ----------

const ann = await ensureCustomer({ name: "Ann Example", email: "ann@example.com", phone: "+1 555 0100 111" });
const annActor = { email: boss.email, userId: null, role: "admin" as const };
const soon = shift(5);
await customers.updateCustomer(ann, { birthday: `1990-${soon.slice(5)}` }, annActor);
const coming = await customers.upcomingBirthdays("sales");
check("a birthday in 5 days is listed with the age", coming.length === 1 && coming[0].inDays === 5 && coming[0].on === soon && coming[0].turning === Number(soon.slice(0, 4)) - 1990, JSON.stringify(coming));
await customers.updateCustomer(ann, { phone: "+1 555 0100 222" }, annActor);
check("saving the phone keeps the birthday", (await customers.customerById(ann))?.birthday === `1990-${soon.slice(5)}`);
check("the profile shows the birthday", (await customers.customerProfile(ann, "coordinator"))?.customer.birthday === `1990-${soon.slice(5)}`);
check("a birthday in the future is refused", await refused(() => customers.updateCustomer(ann, { birthday: shift(2) }, annActor), 400));
check("a day that does not exist is refused", await refused(() => customers.updateCustomer(ann, { birthday: "1990-02-30" }, annActor), 400));
await customers.updateCustomer(ann, { birthday: `1990-${shift(-1).slice(5)}` }, annActor);
check("yesterday's birthday is not coming up", (await customers.upcomingBirthdays("admin")).length === 0);
await customers.updateCustomer(ann, { birthday: null }, annActor);
check("a birthday can be cleared", (await customers.customerById(ann))?.birthday === null);
check("crew can't read birthdays", await refused(() => customers.upcomingBirthdays("staff"), 403));

// ---------- Call and message log ----------

async function lead(name: string, customerId: string | null) {
  const id = crypto.randomUUID();
  await db!.prepare("INSERT INTO leads (id, source, name, email, event_type, customer_id) VALUES (?, 'contact', ?, ?, 'Wedding', ?)").bind(id, name, "ann@example.com", customerId).run();
  return id;
}
const keep = await lead("Ann lead", ann);
const drop = await lead("Ann lead again", ann);
const onClient = { kind: "client" as const, id: ann };
await addContact(coordinator, onClient, { kind: "call", direction: "in", summary: "  Asked about uplights " });
await addContact(sales, { kind: "lead", id: drop }, { kind: "text", direction: "out", summary: "Sent the price list", day: shift(-3) });
const log = await contactDesk("coordinator", onClient);
check("a client's log includes notes from their leads", log.items.length === 2 && log.items[0].summary === "Asked about uplights" && log.items[1].leadId === drop, JSON.stringify(log));
check("a past day is kept", new Date(log.items[1].happenedAt).toLocaleDateString("en-CA", { timeZone: "America/New_York" }) === shift(-3), log.items[1].happenedAt);
check("times are in the format every browser can read", log.items.every((item) => /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(item.happenedAt)), log.items[0].happenedAt);
check("an empty note is refused", await refused(() => addContact(boss, onClient, { kind: "call", direction: "in", summary: "  " }), 400));
check("a day that has not happened is refused", await refused(() => addContact(boss, onClient, { kind: "call", direction: "in", summary: "x", day: shift(1) }), 400));
check("an unknown client is refused", await refused(() => addContact(boss, { kind: "client", id: crypto.randomUUID() }, { kind: "call", direction: "in", summary: "x" }), 404));
check("a broken id is refused", await refused(() => contactDesk("admin", { kind: "lead", id: "nope" }), 404));
check("crew can't read or write the log", await refused(() => contactDesk("staff", onClient), 403) && await refused(() => addContact(crew, onClient, { kind: "call", direction: "in", summary: "x" }), 403));
check("sales can't remove someone else's note", await refused(() => removeContact(sales, log.items[0].id), 403));
await removeContact(sales, log.items[1].id);
check("people remove their own notes", (await contactDesk("admin", onClient)).items.length === 1);
check("a removed note can't be removed twice", await refused(() => removeContact(boss, log.items[1].id), 404));
check("a removed note stays in the audit history", (await count("SELECT count(*)::int AS n FROM admin_audit WHERE action = 'contact_log_removed' AND before_value->>'summary' = 'Sent the price list'")) === 1);

await addContact(sales, { kind: "lead", id: drop }, { kind: "email", direction: "in", summary: "Moves with the merge" });
await mergeLeads(keep, drop, { email: boss.email, userId: null, role: "admin" } as Parameters<typeof mergeLeads>[2]);
const kept = await contactDesk("admin", { kind: "lead", id: keep });
check("merging leads keeps the notes", kept.items.some((item) => item.summary === "Moves with the merge"), JSON.stringify(kept.items));
check("a merged lead takes no new notes", !(await contactDesk("admin", { kind: "lead", id: drop })).canWrite && await refused(() => addContact(boss, { kind: "lead", id: drop }, { kind: "call", direction: "in", summary: "x" }), 409));

const twin = await ensureCustomer({ name: "Ann Example", email: "", phone: "+1 555 0100 222" });
await customers.updateCustomer(twin, { birthday: "1990-04-04" }, annActor);
await addContact(boss, { kind: "client", id: twin }, { kind: "meeting", direction: "out", summary: "Met at the hall" });
await customers.mergeCustomers(ann, twin, annActor);
check("merging clients keeps the notes and the birthday", (await contactDesk("admin", onClient)).items.some((item) => item.summary === "Met at the hall") && (await customers.customerById(ann))?.birthday === "1990-04-04");

// ---------- Document templates ----------

const before = await templateDesk("coordinator");
check("the built-in documents are offered at first", before.choices.length === documentTemplates.length && before.templates.length === 0 && !before.canWrite);
const agreement = await saveTemplate(boss, { title: "entertainment agreement", body: "Dear {{client_name}}, {{oops}}", active: true });
const after = await templateDesk("admin");
check("your own wording replaces the built-in one with that name", after.choices.length === documentTemplates.length && after.choices[0].body.startsWith("Dear") && !after.choices.some((item) => item.title === "Entertainment Agreement"));
check("an unknown tag is pointed out", after.templates[0].unknownTags.join() === "oops");
check("spaces inside a known tag are fine", unknownTags("{{ total }} {{total}}").length === 0);
check("two documents can't share a name", await refused(() => saveTemplate(boss, { title: "Entertainment Agreement", body: "x", active: true }), 409));
await saveTemplate(boss, { id: agreement, title: "Entertainment Agreement", body: "Hello", active: false });
check("a hidden document is not offered", !(await templateDesk("admin")).choices.some((item) => item.title === "Entertainment Agreement"));
check("a blank name or blank words are refused", await refused(() => saveTemplate(boss, { title: " ", body: "x", active: true }), 400) && await refused(() => saveTemplate(boss, { title: "A", body: " ", active: true }), 400));
check("an unknown document can't be changed", await refused(() => saveTemplate(boss, { id: crypto.randomUUID(), title: "B", body: "x", active: true }), 404));
check("coordinators can't change the wording", await refused(() => saveTemplate(coordinator, { title: "C", body: "x", active: true }), 403));

const planner = newPlannerData({ clientNames: "Ann", email: "a@example.com", phone: "", eventType: "Wedding", eventDate: "2030-06-01", venueName: "", guestCount: "" } as Parameters<typeof newPlannerData>[0]);
const filled = fillMergeTags(mergeTags.map((tag) => `{{${tag}}}`).join(" "), planner, newAdminData());
check("every tag on the list really fills in", !filled.includes("{{"), filled);

// ---------- Reviews ----------

async function event(name: string, eventDate: string, evaluation?: object) {
  const id = crypto.randomUUID();
  const plannerId = crypto.randomUUID();
  await createEventRecord({ id, customerId: ann, name, eventType: "Wedding", eventDate, startTime: "18:00", endTime: "23:00" });
  await db!.prepare("INSERT INTO planner_events (id, code, password_hash, guest_code, guest_password, data, admin_data, event_id) VALUES (?, ?, 'x', ?, 'x', ?::jsonb, '{}'::jsonb, ?)")
    .bind(plannerId, plannerId.slice(0, 8), plannerId.slice(9, 18), JSON.stringify(evaluation ? { evaluation } : {}), id).run();
  return plannerId;
}
check("no reviews gives no made-up score", (await reviewDesk("sales")).summary.average === null && (await reviewDesk("sales")).summary.recommendPercent === null);
await event("Great night", shift(-10), { ratings: { Music: 5, Lighting: 4 }, comments: "=Loved it", recommend: true, submittedAt: "2030-01-02T00:00:00.000Z" });
await event("Okay night", shift(-20), { ratings: { Music: 3 }, comments: "", recommend: false, submittedAt: "2030-01-01T00:00:00.000Z" });
const quiet = await event("Quiet night", shift(-7));
await event("Future night", shift(30));
const originalError = console.error;
console.error = () => {};
await event("Broken night", shift(-9), { ratings: { Music: 99 }, submittedAt: "2030-01-03T00:00:00.000Z" });
const reviews = await reviewDesk("coordinator");
console.error = originalError;
check("scores, areas, and recommends add up", reviews.summary.count === 2 && reviews.summary.average === 4 && reviews.summary.recommendPercent === 50 && reviews.summary.areas.length === 2 && reviews.summary.areas.every((area) => area.average === 4), JSON.stringify(reviews.summary));
check("the newest review is first", reviews.reviews[0].eventName === "Great night" && reviews.reviews[0].average === 4.5);
check("only past events without a review are waiting", reviews.waiting.length === 1 && reviews.waiting[0].plannerId === quiet, JSON.stringify(reviews.waiting));
check("crew can't read reviews", await refused(() => reviewDesk("staff"), 403));

// ---------- Import ----------

const sheet = [
  "First Name,Last Name,Email,Home Phone,Cell Phone,Birthday,Spouse",
  "Bea,Best,BEA@example.com,+1 555 0100 301,+1 555 0100 302,6/5/1988,Al",
  "Ann,Again,ann@example.com,,,,",
  "Bea,Copy,bea@example.com,,,,",
  "Cal,Call,,+1 555 0100 303,,13/45/1988,",
  ",,nobody@example.com,,,,",
  "Dee,Dot,not-an-email,,,,",
  "\"Eve, the \"\"Great\"\"\",,eve@example.com,,,,",
].join("\r\n");
const people = async () => count("SELECT count(*)::int AS n FROM customers");
const start = await people();
const plan = await data.previewImport(boss, "clients", sheet);
check("the preview counts adds, skips, and problems", plan.counts.add === 3 && plan.counts.skip === 2 && plan.counts.problem === 2, JSON.stringify(plan));
check("the preview saves nothing", (await people()) === start);
check("a column that is not used is named", plan.columns.find((column) => column.heading === "Spouse")?.usedAs === null);
check("an unreadable birthday is said out loud", plan.lines.some((line) => line.name === "Cal Call" && line.note.includes("13/45/1988")));
const imported = await data.runImport(boss, "clients", sheet);
check("the import adds what the preview said", imported.added === 3 && (await people()) === start + 3, JSON.stringify(imported));
const bea = await db.prepare("SELECT name, phone, birthday::text AS birthday FROM customers WHERE email = 'bea@example.com'").first<{ name: string; phone: string; birthday: string }>();
check("names, cell phone, and birthday land in the right place", bea?.name === "Bea Best" && bea.phone === "+1 555 0100 302" && bea.birthday === "1988-06-05", JSON.stringify(bea));
check("an existing client is not changed", (await customers.customerById(ann))?.name === "Ann Example");
check("importing the same file again adds nothing", (await data.runImport(boss, "clients", sheet)).added === 0 && (await people()) === start + 3);
const twice = "Name,Phone\nFay Fast,+1 555 0100 310\nGus Good,+1 555 0100 311";
const race = await Promise.all([data.runImport(boss, "clients", twice), data.runImport(boss, "clients", twice)]);
check("two imports at once add each client once", race[0].added + race[1].added === 2 && (await people()) === start + 5, JSON.stringify(race.map((item) => item.added)));
check("a file with no name column is refused", await refused(() => data.previewImport(boss, "clients", "Email\nx@example.com"), 400));
check("an empty file is refused", await refused(() => data.previewImport(boss, "clients", "  "), 400));
check("a broken quote is refused", await refused(() => parseCsv("Name\n\"Ann"), 400));
check("too many rows are refused", await refused(() => parseCsv(`Name\n${"x\n".repeat(csvLimits.rows + 1)}`), 413));
check("coordinators can't import clients", await refused(() => data.runImport(coordinator, "clients", twice), 403));

const halls = "Venue Name;Street Address;City;State;Zip;Contact;Phone;Notes\nHall One;1 Main St;Town;NY;11111;Pat;+1 555 0100 320;Load in at back\nhall one;;;;;;;";
const venues = await data.runImport(coordinator, "venues", halls);
const hall = await db.prepare("SELECT area, address, notes, published FROM venues WHERE name = 'Hall One'").first<{ area: string; address: string; notes: string; published: boolean }>();
check("a venue keeps its address and contact", venues.added === 1 && hall?.address === "1 Main St, Town, NY 11111" && hall.area === "Town" && hall.notes.startsWith("Contact: Pat · +1 555 0100 320") && hall.notes.includes("Load in at back"), JSON.stringify(hall));
check("an imported venue is not put on the website", hall?.published === false);
const vendors = await data.runImport(boss, "vendors", "Company,Type,First Name,Last Name,Email\nBloom Co,Florist,Lee,Lane,lee@example.com");
const vendor = await db.prepare("SELECT category, contact_name, email FROM vendors WHERE name = 'Bloom Co'").first<{ category: string; contact_name: string; email: string }>();
check("a vendor keeps its category and contact", vendors.added === 1 && vendor?.category === "Florist" && vendor.contact_name === "Lee Lane" && vendor.email === "lee@example.com", JSON.stringify(vendor));

// ---------- Export ----------

const kinds = Object.keys(data.exportSheets) as (keyof typeof data.exportSheets)[];
const files = await Promise.all(kinds.map((kind) => data.exportCsv(boss, kind)));
check("every download opens and has the right columns", files.every((file, index) => file.body.split("\r\n")[0].split(",").length === data.exportSheets[kinds[index]].header.length && file.filename.endsWith(".csv")));
const clientFile = parseCsv(files[kinds.indexOf("clients")].body);
check("the client download has every client", clientFile.rows.length === start + 5 && clientFile.rows.every((row) => row.length === clientFile.header.length));
check("the client download comes back in with nothing new", (await data.previewImport(boss, "clients", files[kinds.indexOf("clients")].body)).counts.add === 0);
check("a comment that looks like a formula is made safe", files[kinds.indexOf("reviews")].body.includes("'=Loved it"));
check("quotes and line breaks survive the round trip", parseCsv(toCsv(["a", "b"], [["x \"y\"", "one\ntwo"]])).rows[0].join("|") === "x \"y\"|one\ntwo");
check("downloads are in the audit history", (await count("SELECT count(*)::int AS n FROM admin_audit WHERE action = 'records_exported'")) === kinds.length);
check("sales can't download staff", await refused(() => data.exportCsv(sales, "staff"), 403));
check("crew can't download anything", (await Promise.all(kinds.map((kind) => refused(() => data.exportCsv(crew, kind), 403)))).every(Boolean));
const desk = data.dataDesk("sales");
check("people only see the downloads they can open", desk.imports.join() === "clients" && !desk.exports.some((item) => item.kind === "staff") && desk.exports.some((item) => item.kind === "payments"));
check("made-up download names are not found", !data.isExportKind("toString") && !data.isExportKind("users"));

for (const item of results) console.log(`${item.pass ? "PASS" : "FAIL"} ${item.name}${item.pass || !item.detail ? "" : ` -- ${item.detail}`}`);
const failed = results.filter((item) => !item.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
