import { audit } from "@/lib/audit";
import { can, type Role } from "@/lib/authz";
import { AppError } from "@/lib/errors";
import { assertOffice, clip, database, requireId, type OfficeActor } from "@/lib/office-input";
import { documentTemplates, mergeTags } from "@/lib/planner";

// The office's own contract, invoice, and letter wording. Using a template copies it into the event,
// so changing it later never changes a document that was already made, sent, or signed.

const MAX_BODY = 40_000;

export type DocumentTemplate = { id: string; title: string; body: string; active: boolean; updatedAt: string; unknownTags: string[] };
export type TemplateDesk = {
  templates: DocumentTemplate[];
  /** What the event page offers: the office's own wording, plus built-in ones it has not replaced. */
  choices: { title: string; body: string }[];
  starters: { title: string; body: string }[];
  tags: readonly string[];
  canWrite: boolean;
};

export function unknownTags(body: string) {
  const known = new Set<string>(mergeTags);
  return [...new Set([...body.matchAll(/\{\{\s*([^{}]*?)\s*\}\}/g)].map((match) => match[1]).filter((tag) => !known.has(tag)))];
}

export async function templateDesk(role: Role): Promise<TemplateDesk> {
  assertOffice(role, "events.read");
  const rows = await database().prepare(
    "SELECT id, title, body, active, updated_at FROM document_templates ORDER BY active DESC, lower(title)",
  ).all<{ id: string; title: string; body: string; active: boolean; updated_at: string }>();
  const own = new Set(rows.results.map((row) => row.title.toLowerCase()));
  return {
    templates: rows.results.map((row) => ({ id: row.id, title: row.title, body: row.body, active: row.active, updatedAt: row.updated_at, unknownTags: unknownTags(row.body) })),
    choices: [
      ...rows.results.filter((row) => row.active).map(({ title, body }) => ({ title, body })),
      ...documentTemplates.filter((item) => !own.has(item.title.toLowerCase())),
    ],
    starters: documentTemplates,
    tags: mergeTags,
    canWrite: can(role, "contracts.write"),
  };
}

export async function saveTemplate(actor: OfficeActor, input: { id?: string | null; title: string; body: string; active: boolean }) {
  assertOffice(actor.role, "contracts.write");
  const title = clip(input.title, 120);
  if (!title) throw new AppError("Give the document a name.", 400);
  if (!input.body.trim()) throw new AppError("Write the document first.", 400);
  if (input.body.length > MAX_BODY) throw new AppError("That document is too long.", 413);
  const db = database();
  const existing = input.id ? requireId(input.id, "That document") : null;
  const clash = await db.prepare("SELECT id FROM document_templates WHERE lower(title) = lower(?)").bind(title).first<{ id: string }>();
  if (clash && clash.id !== existing) throw new AppError("You already have a document with that name.", 409);
  const before = existing ? await db.prepare("SELECT title, body, active FROM document_templates WHERE id = ?").bind(existing).first<{ title: string; body: string; active: boolean }>() : null;
  if (existing && !before) throw new AppError("That document was not found.", 404);
  const id = existing ?? crypto.randomUUID();
  const saved = existing
    ? await db.prepare("UPDATE document_templates SET title = ?, body = ?, active = ?, updated_by = ? WHERE id = ? RETURNING id").bind(title, input.body, input.active, actor.email, id).first<{ id: string }>()
    : await db.prepare("INSERT INTO document_templates (id, title, body, active, updated_by) VALUES (?, ?, ?, ?, ?) ON CONFLICT (lower(title)) DO NOTHING RETURNING id").bind(id, title, input.body, input.active, actor.email).first<{ id: string }>();
  if (!saved) throw new AppError("You already have a document with that name.", 409);
  await audit({
    actorEmail: actor.email, userId: actor.userId, ip: actor.ip, action: existing ? "document_template_updated" : "document_template_created", entity: "document_templates", subjectId: id,
    before: before ?? undefined, after: { title, body: input.body, active: input.active },
  });
  return id;
}
