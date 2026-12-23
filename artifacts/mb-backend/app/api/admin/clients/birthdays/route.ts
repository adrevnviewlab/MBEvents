import { requireActor } from "@/lib/admin";
import { upcomingBirthdays } from "@/lib/customers";
import { fail } from "@/lib/planner-server";

export async function GET(request: Request) {
  try {
    const actor = await requireActor(request, "customers.read");
    return Response.json({ birthdays: await upcomingBirthdays(actor.role) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return fail(error);
  }
}
