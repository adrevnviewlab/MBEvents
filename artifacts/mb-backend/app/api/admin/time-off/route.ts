import { z } from "zod";
import { requireActor } from "@/lib/admin";
import { fail, readJson } from "@/lib/planner-server";
import { clientIp } from "@/lib/request-origin";
import { decideTimeOff, timeOffDesk, withdrawTimeOff } from "@/lib/staff-requests";
import { parseInput } from "@/lib/validate";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("decide"), id: z.string(), decision: z.enum(["approve", "decline"]), note: z.string().max(1000).optional(), evenWithEvents: z.boolean().optional() }).strict(),
  z.object({ action: z.literal("reopen"), id: z.string() }).strict(),
]);

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(request: Request) {
  try {
    const actor = await requireActor(request, "assignments.read");
    return Response.json(await timeOffDesk(actor.role), noStore);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const signedIn = await requireActor(request, "assignments.write");
    const actor = { ...signedIn, ip: clientIp(request) };
    const input = parseInput(schema, await readJson(request));
    if (input.action === "decide") await decideTimeOff(actor, input.id, input);
    else await withdrawTimeOff(actor, input.id, null);
    return Response.json(await timeOffDesk(actor.role), noStore);
  } catch (error) {
    return fail(error);
  }
}
