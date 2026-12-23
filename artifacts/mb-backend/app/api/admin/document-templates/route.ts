import { z } from "zod";
import { requireActor } from "@/lib/admin";
import { saveTemplate, templateDesk } from "@/lib/document-templates";
import { fail, readJson } from "@/lib/planner-server";
import { clientIp } from "@/lib/request-origin";
import { parseInput } from "@/lib/validate";

const schema = z.object({
  id: z.string().max(64).nullable().optional(),
  title: z.string().max(400),
  body: z.string().max(60_000),
  active: z.boolean(),
}).strict();

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(request: Request) {
  try {
    const actor = await requireActor(request, "events.read");
    return Response.json(await templateDesk(actor.role), noStore);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const signedIn = await requireActor(request, "contracts.write");
    await saveTemplate({ ...signedIn, ip: clientIp(request) }, parseInput(schema, await readJson(request)));
    return Response.json(await templateDesk(signedIn.role), noStore);
  } catch (error) {
    return fail(error);
  }
}
