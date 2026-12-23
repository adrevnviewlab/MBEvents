import { z } from "zod";
import { requireEventsActor } from "@/lib/admin";
import { feedStatus, makeFeed, stopFeed } from "@/lib/calendar-feeds";
import { database, type OfficeActor } from "@/lib/office-input";
import { ownPay, removeOwnHours, sendOwnHours } from "@/lib/payroll";
import { fail, PlannerError, readJson } from "@/lib/planner-server";
import { clientIp, publicOrigin } from "@/lib/request-origin";
import { askTimeOff, crewNews, ownTimeOff, withdrawTimeOff } from "@/lib/staff-requests";
import { parseInput } from "@/lib/validate";

// The signed-in staff member's own hours, pay, time off, news, and calendar link. Nobody else's.

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sendHours"), workedOn: z.string(), hours: z.number({ invalid_type_error: "Enter the hours." }), note: z.string().max(1000).optional(), eventId: z.string().nullable().optional() }).strict(),
  z.object({ action: z.literal("removeHours"), id: z.string() }).strict(),
  z.object({ action: z.literal("askTimeOff"), startsOn: z.string(), endsOn: z.string().optional(), reason: z.string().max(1000).optional() }).strict(),
  z.object({ action: z.literal("withdrawTimeOff"), id: z.string() }).strict(),
  z.object({ action: z.literal("makeCalendar") }).strict(),
  z.object({ action: z.literal("stopCalendar") }).strict(),
]);

async function own(request: Request): Promise<{ actor: OfficeActor; staffId: string }> {
  const actor = await requireEventsActor(request);
  if (!actor.userId) throw new PlannerError("This login is not linked to a person.", 403);
  const staff = await database().prepare("SELECT id FROM staff WHERE user_id = ?").bind(actor.userId).first<{ id: string }>();
  if (!staff) throw new PlannerError("No staff profile is linked to this login.", 403);
  return { actor: { ...actor, ip: clientIp(request) }, staffId: staff.id };
}

async function desk(email: string, staffId: string) {
  const [pay, timeOff, news, calendar] = await Promise.all([ownPay(staffId), ownTimeOff(staffId), crewNews(), feedStatus("staff", email)]);
  return { pay, timeOff, news, calendar };
}

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(request: Request) {
  try {
    const { actor, staffId } = await own(request);
    return Response.json(await desk(actor.email, staffId), noStore);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const { actor, staffId } = await own(request);
    const input = parseInput(schema, await readJson(request));
    let link: string | undefined;
    if (input.action === "sendHours") await sendOwnHours(actor, staffId, input);
    else if (input.action === "removeHours") await removeOwnHours(actor, staffId, input.id);
    else if (input.action === "askTimeOff") await askTimeOff(actor, staffId, input);
    else if (input.action === "withdrawTimeOff") await withdrawTimeOff(actor, input.id, staffId);
    else if (input.action === "makeCalendar") link = `${publicOrigin(request)}/api/calendar-feed/${await makeFeed(actor, "staff", staffId)}.ics`;
    else await stopFeed(actor, "staff");
    return Response.json({ ...(await desk(actor.email, staffId)), link }, noStore);
  } catch (error) {
    return fail(error);
  }
}
