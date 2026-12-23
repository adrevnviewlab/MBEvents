import { z } from "zod";
import { requireActor } from "@/lib/admin";
import { fail, readJson } from "@/lib/planner-server";
import { clientIp } from "@/lib/request-origin";
import { announcements, postAnnouncement, removeAnnouncement } from "@/lib/staff-requests";
import { parseInput } from "@/lib/validate";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("post"), title: z.string().max(400), body: z.string().max(8000).optional(), showUntil: z.string().nullable().optional() }).strict(),
  z.object({ action: z.literal("remove"), id: z.string() }).strict(),
]);

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(request: Request) {
  try {
    const actor = await requireActor(request, "assignments.read");
    return Response.json(await announcements(actor.role), noStore);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const signedIn = await requireActor(request, "assignments.write");
    const actor = { ...signedIn, ip: clientIp(request) };
    const input = parseInput(schema, await readJson(request));
    if (input.action === "post") await postAnnouncement(actor, input);
    else await removeAnnouncement(actor, input.id);
    return Response.json(await announcements(actor.role), noStore);
  } catch (error) {
    return fail(error);
  }
}
