"use client";

import { useState } from "react";
import { Field, Section, Text } from "@/components/planner/ui";
import { useDesk } from "@/components/office/desk-kit";
import type { TemplateDesk } from "@/lib/document-templates";

type Draft = { id: string | null; title: string; body: string; active: boolean };

export function DocumentTemplatesPanel() {
  const { desk, error, busy, send } = useDesk<TemplateDesk>("/api/admin/document-templates");
  const [draft, setDraft] = useState<Draft | null>(null);
  const own = new Set(desk?.templates.map((item) => item.title.toLowerCase()));
  return (
    <div id="documents">
      <Section eyebrow="Documents" title="Contracts, invoices & letters" intro="Your own wording for new documents. Changing it here never changes a document you already made, sent, or had signed.">
        {error && <p className="pl-warn" role="alert">{error}</p>}
        {!desk ? (error ? null : <p className="pl-empty">Loading…</p>) : (
          <>
            {desk.canWrite ? (
              <div className="pl-add">
                {desk.starters.filter((item) => !own.has(item.title.toLowerCase())).map((item) => (
                  <button key={item.title} type="button" className="pl-btn ghost" onClick={() => setDraft({ id: null, ...item, active: true })}>Change the {item.title}</button>
                ))}
                <button type="button" className="pl-btn ghost" onClick={() => setDraft({ id: null, title: "", body: "", active: true })}>New document</button>
              </div>
            ) : null}
            <div className="pl-card">
              {desk.templates.length ? desk.templates.map((item) => (
                <div className="pl-row" key={item.id}>
                  <span className="t"><strong>{item.title}</strong>{item.unknownTags.length ? <small> · Check these tags: {item.unknownTags.map((tag) => `{{${tag}}}`).join(" ")}</small> : null}</span>
                  <span className={`pl-tag ${item.active ? "ok" : ""}`}>{item.active ? "In use" : "Hidden"}</span>
                  {desk.canWrite ? <button type="button" className="pl-link" onClick={() => setDraft({ id: item.id, title: item.title, body: item.body, active: item.active })}>Edit</button> : null}
                </div>
              )) : <p className="pl-empty">You are using the built-in {desk.starters.map((item) => item.title).join(" and ")}.</p>}
            </div>
            {draft ? (
              <form className="pl-card pl-form" onSubmit={async (event) => { event.preventDefault(); if (await send(draft)) setDraft(null); }}>
                <Field label="Name"><Text value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} /></Field>
                <label className="pl-check"><input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} /> Offer it on every event</label>
                <Field label="Words" wide><textarea rows={18} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></Field>
                <p className="pl-intro wide">These fill in by themselves: {desk.tags.map((tag) => `{{${tag}}}`).join(" ")}</p>
                <div className="wide pl-actions">
                  <button className="pl-btn" disabled={busy || !draft.title.trim() || !draft.body.trim()}>Save</button>
                  <button type="button" className="pl-btn ghost" onClick={() => setDraft(null)}>Cancel</button>
                </div>
              </form>
            ) : null}
          </>
        )}
      </Section>
    </div>
  );
}
