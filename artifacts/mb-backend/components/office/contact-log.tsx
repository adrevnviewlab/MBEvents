"use client";

import { useState, type FormEvent } from "react";
import { Field, Text } from "@/components/planner/ui";
import { useDesk } from "@/components/office/desk-kit";
import type { ContactDesk, ContactKind } from "@/lib/contact-log";

const kinds: { id: ContactKind; label: string }[] = [
  { id: "call", label: "Call" }, { id: "text", label: "Text" }, { id: "email", label: "Email" }, { id: "meeting", label: "Meeting" }, { id: "other", label: "Other" },
];

export function ContactLog({ subject, id }: { subject: "client" | "lead"; id: string }) {
  const { desk, error, busy, send } = useDesk<ContactDesk>(`/api/admin/contact-log?${subject}=${encodeURIComponent(id)}`);
  const blank = { kind: "call" as ContactKind, direction: "out" as "in" | "out", summary: "", day: "" };
  const [form, setForm] = useState(blank);
  const on = { on: subject, onId: id };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (await send({ action: "add", ...on, ...form, day: form.day || null })) setForm(blank);
  };
  return (
    <section className="of-panel">
      <div className="of-panel-head">
        <h2>Calls & messages log</h2>
        <span className="of-client-fine">Your own notes. Nothing is sent.</span>
      </div>
      {error && <p className="of-state of-state-error" role="alert">{error}</p>}
      {desk?.canWrite ? (
        <form className="pl-form" onSubmit={save}>
          <Field label="What was it?">
            <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as ContactKind })}>{kinds.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
          </Field>
          <Field label="Who started it?">
            <select value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value as "in" | "out" })}><option value="out">We did</option><option value="in">They did</option></select>
          </Field>
          <Field label="Day"><input type="date" max={desk.today} value={form.day || desk.today} onChange={(e) => setForm({ ...form, day: e.target.value })} /></Field>
          <Field label="What was said?" wide><Text area value={form.summary} onChange={(v) => setForm({ ...form, summary: v })} /></Field>
          <div className="wide"><button className="pl-btn sm" disabled={busy || !form.summary.trim()}>Save to the log</button></div>
        </form>
      ) : null}
      {desk?.items.length ? desk.items.map((item) => (
        <div className="of-crm-activity" key={item.id}>
          <span>
            <span style={{ whiteSpace: "pre-wrap" }}>{item.summary}</span>
            <small>
              {kinds.find((kind) => kind.id === item.kind)?.label} {item.direction === "in" ? "from them" : "from us"} · {new Date(item.happenedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              {item.actorEmail ? ` · ${item.actorEmail}` : ""}{subject === "client" && item.leadId ? <> · <a href={`/admin/leads/${item.leadId}`}>on their lead</a></> : null}
            </small>
          </span>
          {desk.canWrite ? <button type="button" className="pl-link" disabled={busy} onClick={() => { if (window.confirm("Remove this note?")) void send({ action: "remove", ...on, id: item.id }); }}>Remove</button> : null}
        </div>
      )) : desk ? <p className="pl-empty">Nothing logged yet.</p> : null}
    </section>
  );
}
