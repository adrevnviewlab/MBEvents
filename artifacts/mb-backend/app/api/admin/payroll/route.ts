import { z } from "zod";
import { requireActor } from "@/lib/admin";
import { csvResponse } from "@/lib/csv";
import { addHours, decideHours, paymentsCsv, payrollDesk, recordPayment, setEventPay, setStaffSeeOwnPay, voidPayment } from "@/lib/payroll";
import { fail, readJson } from "@/lib/planner-server";
import { clientIp } from "@/lib/request-origin";
import { parseInput } from "@/lib/validate";

const ids = z.array(z.string().max(40)).max(500);
const note = z.string().max(2000).optional();
const cents = z.number({ invalid_type_error: "Enter an amount." }).int();
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("eventPay"), id: z.string(), amountCents: cents.nullable() }).strict(),
  z.object({
    action: z.literal("addHours"), staffId: z.string(), workedOn: z.string(), hours: z.number({ invalid_type_error: "Enter the hours." }),
    rateCents: cents.nullable(), note, eventId: z.string().nullable().optional(),
  }).strict(),
  z.object({ action: z.literal("decideHours"), id: z.string(), decision: z.enum(["approve", "decline"]), rateCents: cents.nullable().optional() }).strict(),
  z.object({
    action: z.literal("pay"), staffId: z.string(), paidOn: z.string(), method: note, reference: note, notes: note, assignmentIds: ids, hoursIds: ids,
    extras: z.array(z.object({ label: z.string().max(400), amountCents: cents }).strict()).max(20), expectedTotalCents: cents,
  }).strict(),
  z.object({ action: z.literal("void"), id: z.string(), reason: z.string().max(1000) }).strict(),
  z.object({ action: z.literal("visibility"), visible: z.boolean() }).strict(),
]);

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(request: Request) {
  try {
    const actor = await requireActor(request, "payments.read");
    const params = new URL(request.url).searchParams;
    if (params.get("csv")) return csvResponse("mb-staff-pay.csv", await paymentsCsv(actor.role, { from: params.get("from"), to: params.get("to") }));
    return Response.json(await payrollDesk(actor.role), noStore);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const signedIn = await requireActor(request, "payments.write");
    const actor = { ...signedIn, ip: clientIp(request) };
    const input = parseInput(schema, await readJson(request));
    if (input.action === "eventPay") await setEventPay(actor, input.id, input.amountCents);
    else if (input.action === "addHours") await addHours(actor, input.staffId, input);
    else if (input.action === "decideHours") await decideHours(actor, input.id, input.decision, input.rateCents);
    else if (input.action === "pay") await recordPayment(actor, input);
    else if (input.action === "void") await voidPayment(actor, input.id, input.reason);
    else await setStaffSeeOwnPay(actor, input.visible);
    return Response.json(await payrollDesk(actor.role), noStore);
  } catch (error) {
    return fail(error);
  }
}
