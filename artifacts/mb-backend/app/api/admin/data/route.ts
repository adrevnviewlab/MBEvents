import { z } from "zod";
import { requireActor } from "@/lib/admin";
import { csvLimits } from "@/lib/csv";
import { dataDesk, importKinds, previewImport, runImport } from "@/lib/office-data";
import { fail, readJson } from "@/lib/planner-server";
import { clientIp } from "@/lib/request-origin";
import { parseInput } from "@/lib/validate";

const schema = z.object({
  action: z.enum(["preview", "import"]),
  kind: z.enum(importKinds),
  csv: z.string().min(1).max(csvLimits.characters + 1),
}).strict();

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(request: Request) {
  try {
    const actor = await requireActor(request, "customers.read");
    return Response.json(dataDesk(actor.role), noStore);
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const signedIn = await requireActor(request, "customers.read");
    const actor = { ...signedIn, ip: clientIp(request) };
    const input = parseInput(schema, await readJson(request));
    if (input.action === "preview") return Response.json({ plan: await previewImport(actor, input.kind, input.csv) }, noStore);
    return Response.json(await runImport(actor, input.kind, input.csv), noStore);
  } catch (error) {
    return fail(error);
  }
}
