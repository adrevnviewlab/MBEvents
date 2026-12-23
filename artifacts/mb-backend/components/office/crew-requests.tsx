"use client";

import { useState, type FormEvent } from "react";
import { Field, Text } from "@/components/planner/ui";
import { dayLabel, DeskHead, useDesk } from "@/components/office/desk-kit";
import type { Announcement, TimeOff } from "@/lib/staff-requests";

const days = (row: { startsOn: string; endsOn: string }) => (row.startsOn === row.endsOn ? dayLabel(row.startsOn) : `${dayLabel(row.startsOn)} to ${dayLabel(row.endsOn)}`);

type TimeOffDesk = { waiting: TimeOff[]; answered: TimeOff[]; canWrite: boolean };

export function TimeOffDeskView() {
  const { desk, error, busy, send } = useDesk<TimeOffDesk>("/api/admin/time-off");
  return (
    <div className="pl-wrap">
      <DeskHead kicker="Operations" title="Time off">
        Your crew asks from their own page. When you say yes, those days are blocked and nobody can put them on an event by mistake.
      </DeskHead>
      {error && <p className="pl-warn" role="alert">{error}</p>}
      {!desk ? (error ? null : <p className="pl-empty">Loading…</p>) : (
        <>
          <h2 className="pl-h3">Waiting for you</h2>
          {desk.waiting.length
            ? desk.waiting.map((row) => <Request key={row.id} row={row} canWrite={desk.canWrite} busy={busy} send={send} />)
            : <p className="pl-empty">No requests are waiting.</p>}
          <h2 className="pl-h3">Answered</h2>
          <div className="pl-card">
            {desk.answered.length ? desk.answered.map((row) => (
              <div className="pl-row" key={row.id}>
                <span className="t"><strong>{row.staffName}</strong> <small>{[days(row), row.reason, row.officeNote && `You said: ${row.officeNote}`].filter(Boolean).join(" · ")}</small></span>
                <span className={`pl-tag ${row.status === "approved" && !row.reopened ? "ok" : row.status === "declined" ? "bad" : ""}`}>
                  {row.reopened ? "Days opened again" : row.status === "approved" ? "Approved" : row.status === "declined" ? "Declined" : "Taken back"}
                </span>
                {desk.canWrite && row.status === "approved" && !row.reopened
                  ? <button type="button" className="pl-link" disabled={busy} onClick={() => { if (window.confirm(`Open these days again for ${row.staffName}?`)) void send({ action: "reopen", id: row.id }); }}>Open the days again</button>
                  : null}
              </div>
            )) : <p className="pl-empty">Nothing yet.</p>}
          </div>
        </>
      )}
    </div>
  );
}

function Request({ row, canWrite, busy, send }: { row: TimeOff; canWrite: boolean; busy: boolean; send: (body: unknown) => Promise<unknown> }) {
  const [note, setNote] = useState("");
  const decide = (decision: "approve" | "decline") => void send({ action: "decide", id: row.id, decision, note, evenWithEvents: decision === "approve" && row.clashes.length > 0 });
  return (
    <section className="pl-card">
      <div className="pl-row"><span className="t"><strong>{row.staffName}</strong> <small>{days(row)}{row.reason ? ` · ${row.reason}` : ""}</small></span></div>
      {row.clashes.length ? (
        <p className="pl-warn">
          Already on {row.clashes.map((event, index) => <span key={event.eventId}>{index ? ", " : ""}<a href={`/admin/planner/${event.eventId}?room=operations`}>{event.name || "an event"} ({dayLabel(event.date)})</a></span>)}.
          Saying yes does not take them off. Find someone else for it first.
        </p>
      ) : null}
      {canWrite ? (
        <>
          <Field label="Note to them (optional)" wide><Text value={note} onChange={setNote} /></Field>
          <div className="pl-actions">
            <button type="button" className="pl-btn" disabled={busy} onClick={() => decide("approve")}>{row.clashes.length ? "Approve anyway" : "Approve"}</button>
            <button type="button" className="pl-btn ghost" disabled={busy} onClick={() => decide("decline")}>Decline</button>
          </div>
        </>
      ) : null}
    </section>
  );
}

export function CrewNewsDesk() {
  const { desk, error, busy, send } = useDesk<{ items: Announcement[]; canWrite: boolean }>("/api/admin/announcements");
  const blank = { title: "", body: "", showUntil: "" };
  const [form, setForm] = useState(blank);
  const post = async (event: FormEvent) => {
    event.preventDefault();
    if (await send({ action: "post", title: form.title, body: form.body, showUntil: form.showUntil || null })) setForm(blank);
  };
  return (
    <div className="pl-wrap">
      <DeskHead kicker="Operations" title="Crew news">
        Post something once and every staff member sees it at the top of their own page. It is not sent by email or text.
      </DeskHead>
      {error && <p className="pl-warn" role="alert">{error}</p>}
      {!desk ? (error ? null : <p className="pl-empty">Loading…</p>) : (
        <>
          {desk.canWrite ? (
            <form className="pl-card pl-form" onSubmit={post}>
              <Field label="Title"><Text value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="New load-in rules" /></Field>
              <Field label="Last day to show it (optional)"><input type="date" value={form.showUntil} onChange={(e) => setForm({ ...form, showUntil: e.target.value })} /></Field>
              <Field label="Message" wide><Text area value={form.body} onChange={(v) => setForm({ ...form, body: v })} /></Field>
              <div className="wide"><button className="pl-btn" disabled={busy || !form.title.trim()}>Post to the crew</button></div>
            </form>
          ) : null}
          {desk.items.length ? desk.items.map((item) => (
            <section className="pl-card" key={item.id}>
              <div className="pl-row">
                <span className="t"><strong>{item.title}</strong> <small>Posted {dayLabel(item.postedAt)}{item.showUntil ? ` · shows until ${dayLabel(item.showUntil)}` : ""}</small></span>
                <span className={`pl-tag ${item.live ? "ok" : ""}`}>{item.live ? "Showing" : "Ended"}</span>
                {desk.canWrite ? <button type="button" className="pl-link" disabled={busy} onClick={() => { if (window.confirm(`Remove "${item.title}"?`)) void send({ action: "remove", id: item.id }); }}>Remove</button> : null}
              </div>
              {item.body ? <p className="pl-intro" style={{ whiteSpace: "pre-wrap" }}>{item.body}</p> : null}
            </section>
          )) : <p className="pl-empty">No news posted.</p>}
        </>
      )}
    </div>
  );
}
