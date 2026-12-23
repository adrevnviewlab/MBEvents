import { z } from "zod";
import { requireActor } from "@/lib/admin";
import { feedStatus, makeFeed, stopFeed } from "@/lib/calendar-feeds";
import { fail, readJson } from "@/lib/planner-server";
import { clientIp, publicOrigin } from "@/lib/request-origin";
import { parseInput } from "@/lib/validate";

const schema = z.object({ action: z.enum(["make", "stop"]) }).strict();
const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(request: Request) {
  try {
    const actor = await requireActor(request, "events.read");
    return Response.json(await feedStatus("office", actor.email), noStore);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const signedIn = await requireActor(request, "events.read");
    const actor = { ...signedIn, ip: clientIp(request) };
    const { action } = parseInput(schema, await readJson(request));
    let link: string | null = null;
    if (action === "make") link = `${publicOrigin(request)}/api/calendar-feed/${await makeFeed(actor, "office", null)}.ics`;
    else await stopFeed(actor, "office");
    return Response.json({ ...(await feedStatus("office", actor.email)), link }, noStore);
  } catch (error) {
    return fail(error);
  }
}
