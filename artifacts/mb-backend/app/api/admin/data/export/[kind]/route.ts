import { requireActor } from "@/lib/admin";
import { csvResponse } from "@/lib/csv";
import { exportCsv, isExportKind } from "@/lib/office-data";
import { fail } from "@/lib/planner-server";
import { clientIp } from "@/lib/request-origin";

export async function GET(request: Request, { params }: { params: Promise<{ kind: string }> }) {
  try {
    const actor = await requireActor(request, "office.access");
    const { kind } = await params;
    if (!isExportKind(kind)) return Response.json({ error: "There is no download with that name." }, { status: 404 });
    const file = await exportCsv({ ...actor, ip: clientIp(request) }, kind);
    return csvResponse(file.filename, file.body);
  } catch (error) {
    return fail(error);
  }
}
