import { requireActor } from "@/lib/admin";
import { fail } from "@/lib/planner-server";
import { reviewDesk } from "@/lib/reviews";

export async function GET(request: Request) {
  try {
    const actor = await requireActor(request, "events.read");
    return Response.json(await reviewDesk(actor.role), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return fail(error);
  }
}
