import { z } from "zod";
import { requireActor } from "@/lib/admin";
import { addContact, contactDesk, contactKinds, removeContact } from "@/lib/contact-log";
import { fail, readJson } from "@/lib/planner-server";
import { clientIp } from "@/lib/request-origin";
import { parseInput } from "@/lib/validate";

const subject = { on: z.enum(["client", "lead"]), onId: z.string().max(64) };
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), ...subject, kind: z.enum(contactKinds), direction: z.enum(["in", "out"]), summary: z.string().max(4000), day: z.string().nullable().optional() }).strict(),
  z.object({ action: z.literal("remove"), ...subject, id: z.string().max(64) }).strict(),
]);

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(request: Request) {
  try {
    const query = new URL(request.url).searchParams;
    const kind = query.get("client") ? "client" as const : "lead" as const;
    const actor = await requireActor(request, kind === "client" ? "customers.read" : "leads.read");
    return Response.json(await contactDesk(actor.role, { kind, id: query.get(kind) ?? "" }), noStore);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const signedIn = await requireActor(request, "leads.write");
    const actor = { ...signedIn, ip: clientIp(request) };
    const input = parseInput(schema, await readJson(request));
    const on = { kind: input.on, id: input.onId };
    if (input.action === "add") await addContact(actor, on, input);
    else await removeContact(actor, input.id);
    return Response.json(await contactDesk(actor.role, on), noStore);
  } catch (error) {
    return fail(error);
  }
}
