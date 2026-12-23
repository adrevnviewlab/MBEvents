import { z } from "zod";
import { requireActor } from "@/lib/admin";
import { csvResponse } from "@/lib/csv";
import { moneyBook, moneyCsv, removeMoneyRow, saveExpense, saveIncome, saveTrip } from "@/lib/money-book";
import { fail, readJson } from "@/lib/planner-server";
import { clientIp } from "@/lib/request-origin";
import { parseInput } from "@/lib/validate";

const text = z.string().max(4000).optional();
const id = z.string().max(40).nullable().optional();
const cents = z.number({ invalid_type_error: "Enter an amount." }).int();
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("expense"), id, spentOn: z.string(), label: z.string(), payee: text, category: z.string(), amountCents: cents, method: text, notes: text }).strict(),
  z.object({ action: z.literal("income"), id, receivedOn: z.string(), label: z.string(), payer: text, amountCents: cents, method: text, notes: text }).strict(),
  z.object({
    action: z.literal("trip"), id, drivenOn: z.string(), driver: text, fromPlace: text, toPlace: text, purpose: text,
    miles: z.number({ invalid_type_error: "Enter the miles driven." }), rateMills: z.number().int().nullable().optional(), eventId: id,
  }).strict(),
  z.object({ action: z.literal("remove"), kind: z.enum(["expense", "income", "trip"]), id: z.string() }).strict(),
]);

const noStore = { headers: { "Cache-Control": "no-store" } };

function range(request: Request) {
  const params = new URL(request.url).searchParams;
  return { from: params.get("from"), to: params.get("to") };
}

export async function GET(request: Request) {
  try {
    const actor = await requireActor(request, "payments.read");
    const csv = new URL(request.url).searchParams.get("csv");
    if (csv) return csvResponse(`mb-${csv}s.csv`, await moneyCsv(actor.role, csv, range(request)));
    return Response.json(await moneyBook(actor.role, range(request)), noStore);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const signedIn = await requireActor(request, "payments.write");
    const actor = { ...signedIn, ip: clientIp(request) };
    const input = parseInput(schema, await readJson(request));
    let id: string | null = null;
    if (input.action === "expense") id = await saveExpense(actor, input);
    else if (input.action === "income") id = await saveIncome(actor, input);
    else if (input.action === "trip") id = await saveTrip(actor, input);
    else await removeMoneyRow(actor, input.kind, input.id);
    return Response.json({ id, book: await moneyBook(actor.role, range(request)) }, noStore);
  } catch (error) {
    return fail(error);
  }
}
