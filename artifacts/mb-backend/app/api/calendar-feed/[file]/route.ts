import { readFeed } from "@/lib/calendar-feeds";
import { fail } from "@/lib/planner-server";
import { limits } from "@/lib/rate-limit";

// Read by calendar apps, which can't sign in. The long key in the address is the only way in.
export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  try {
    await limits.calendarFeed(request);
    const calendar = await readFeed((await params).file.replace(/\.ics$/, ""));
    if (!calendar) return new Response("This calendar link is not active.", { status: 404, headers: { "Cache-Control": "no-store" } });
    return new Response(calendar, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'inline; filename="mb-events.ics"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (error) {
    return fail(error);
  }
}
