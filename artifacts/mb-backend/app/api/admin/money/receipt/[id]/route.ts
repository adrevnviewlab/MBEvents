import { requireActor } from "@/lib/admin";
import { AppError } from "@/lib/errors";
import { attachReceipt, readReceipt } from "@/lib/money-book";
import { fail } from "@/lib/planner-server";
import { clientIp } from "@/lib/request-origin";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  try {
    const actor = await requireActor(request, "payments.read");
    const file = await readReceipt(actor.role, (await params).id);
    const body = new ArrayBuffer(file.bytes.byteLength);
    new Uint8Array(body).set(file.bytes);
    return new Response(body, {
      headers: {
        "Content-Type": file.contentType,
        "Content-Disposition": `attachment; filename="${file.filename.replace(/"/g, "")}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const actor = await requireActor(request, "payments.write");
    const file = (await request.formData()).get("file");
    if (!(file instanceof File)) throw new AppError("Choose a photo or PDF of the receipt.", 400);
    await attachReceipt({ ...actor, ip: clientIp(request) }, (await params).id, {
      bytes: new Uint8Array(await file.arrayBuffer()),
      filename: file.name,
      contentType: file.type,
    });
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
