"use client";

import { useState, type FormEvent } from "react";
import { Field, Text } from "@/components/planner/ui";
import { centsFrom, dayLabel, DeskHead, numberFrom, Stat, Tabs, usd, useDesk } from "@/components/office/desk-kit";
import type { HoursRow, PayrollDesk, PayrollPerson, StaffPayment } from "@/lib/payroll";

type Send = (body: unknown) => Promise<PayrollDesk | null>;
type Tab = "owed" | "hours" | "paid";

export function PayrollDeskView() {
  const { desk, error, busy, send, setError } = useDesk<PayrollDesk>("/api/admin/payroll");
  const [tab, setTab] = useState<Tab>("owed");
  const [status, setStatus] = useState("");
  const act = async (body: unknown, done: string) => {
    const answer = await send(body);
    setStatus(answer ? done : "");
    return answer;
  };

  return (
    <div className="pl">
      <div className="pl-wrap">
        <DeskHead kicker="Finances" title="Staff pay">
          Who you owe, for which event or hours, and what you already paid. This page keeps the record. It does not send money: pay your
          people the way you do now, then save it here.
        </DeskHead>
        {error && <p className="pl-warn" role="alert">{error}</p>}
        {status && !error && <p className="pl-intro" role="status">{status}</p>}
        {!desk ? (error ? null : <p className="pl-empty">Loading…</p>) : (
          <>
            <div className="of-stats of-stats-grid" aria-label="Pay totals">
              <Stat label="Owed now" value={usd(desk.owedCents)} note="Past events and approved hours" />
              <Stat label="Coming up" value={usd(desk.comingUpCents)} note="Events that haven't happened yet" />
              <Stat label="Hours to check" value={String(desk.waiting.length)} note="Sent by staff, not answered" />
              <Stat label="No pay set" value={String(desk.people.reduce((sum, person) => sum + person.noPaySet.length, 0))} note="Event jobs with a blank amount" />
            </div>
            <Tabs
              label="Staff pay sections"
              value={tab}
              onChange={(next) => { setTab(next); setStatus(""); setError(""); }}
              options={[{ id: "owed", label: "Who is owed" }, { id: "hours", label: `Hours${desk.waiting.length ? ` (${desk.waiting.length})` : ""}` }, { id: "paid", label: "Paid" }]}
            />
            {tab === "owed" ? <Owed desk={desk} busy={busy} act={act} setError={setError} /> : null}
            {tab === "hours" ? <Hours desk={desk} busy={busy} act={act} setError={setError} /> : null}
            {tab === "paid" ? <Paid desk={desk} busy={busy} act={act} /> : null}
            {desk.canSetVisibility ? (
              <div className="pl-card">
                <label className="pl-row">
                  <input type="checkbox" checked={desk.staffSeeOwnPay} disabled={busy} onChange={(e) => void act({ action: "visibility", visible: e.target.checked }, e.target.checked ? "Staff can now see their own pay." : "Staff no longer see pay.")} />
                  <span className="t"><strong>Let staff see their own pay</strong> <small>Off means amounts stay in the office. On means each person sees only what they are owed and paid.</small></span>
                </label>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

type PanelProps = { desk: PayrollDesk; busy: boolean; act: (body: unknown, done: string) => ReturnType<Send>; setError: (text: string) => void };

function Owed({ desk, busy, act, setError }: PanelProps) {
  const [open, setOpen] = useState("");
  const people = desk.people.filter((person) => person.owed.length || person.noPaySet.length || person.comingUp.length);
  if (!desk.people.length) return <p className="pl-empty">Add your crew under Staff &amp; DJs first.</p>;
  return (
    <>
      {!people.length ? <p className="pl-empty">Nobody is owed anything right now.</p> : people.map((person) => (
        <section className="of-panel" key={person.id} style={{ marginBottom: 14 }}>
          <div className="of-panel-head">
            <h2>{person.name}{person.active ? "" : " (inactive)"}</h2>
            <span className="of-mono">{usd(person.owedCents)} owed</span>
          </div>
          {person.noPaySet.map((job) => (
            <EventPay key={job.id} id={job.id} label={job.label} date={job.date} amountCents={null} desk={desk} busy={busy} act={act} setError={setError} />
          ))}
          {open === person.id
            ? <PayForm key={person.owed.map((line) => line.id).join()} person={person} desk={desk} busy={busy} act={act} setError={setError} close={() => setOpen("")} />
            : person.owed.map((line) => line.kind === "event"
              ? <EventPay key={line.id} id={line.id} label={line.label} date={line.date} amountCents={line.amountCents} desk={desk} busy={busy} act={act} setError={setError} />
              : <div className="pl-row" key={line.id}><span className="t">{line.label} <small>· {dayLabel(line.date)}</small></span><span className="of-mono">{usd(line.amountCents)}</span></div>)}
          {person.comingUp.length ? (
            <details>
              <summary>Coming up: {person.comingUp.length} {person.comingUp.length === 1 ? "event" : "events"}</summary>
              {person.comingUp.map((line) => (
                <EventPay key={line.id} id={line.id} label={line.label} date={line.date} amountCents={line.amountCents} desk={desk} busy={busy} act={act} setError={setError} />
              ))}
            </details>
          ) : null}
          {desk.canWrite && person.owed.length && open !== person.id ? <button type="button" className="pl-btn" onClick={() => setOpen(person.id)}>Record a payment</button> : null}
        </section>
      ))}
    </>
  );
}

function EventPay({ id, label, date, amountCents, desk, busy, act, setError }: { id: string; label: string; date: string | null; amountCents: number | null } & PanelProps) {
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(amountCents === null ? "" : (amountCents / 100).toFixed(2));
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const cents = amount.trim() ? centsFrom(amount) : null;
    if (amount.trim() && cents === null) return setError("Enter the pay as dollars, like 350.00.");
    if (await act({ action: "eventPay", id, amountCents: cents }, "Pay saved.")) setEditing(false);
  };
  return (
    <div className="pl-row">
      <span className="t">{label} <small>· {dayLabel(date)}</small></span>
      {editing ? (
        <form className="of-toolbar" style={{ margin: 0 }} onSubmit={save}>
          <input aria-label={`Pay for ${label}`} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="350.00" inputMode="decimal" size={9} autoFocus />
          <button className="pl-btn sm" disabled={busy}>Save</button>
          <button type="button" className="pl-btn sm ghost" onClick={() => setEditing(false)}>Cancel</button>
        </form>
      ) : (
        <>
          <span className="of-mono">{amountCents === null ? <span className="pl-tag bad">No pay set</span> : usd(amountCents)}</span>
          {desk.canWrite ? <button type="button" className="pl-link" onClick={() => setEditing(true)}>{amountCents === null ? "Set pay" : "Change"}</button> : null}
        </>
      )}
    </div>
  );
}

function PayForm({ person, desk, busy, act, setError, close }: { person: PayrollPerson; close: () => void } & PanelProps) {
  const [picked, setPicked] = useState(() => new Set(person.owed.map((line) => line.id)));
  const [form, setForm] = useState({ paidOn: desk.today, method: "", reference: "", notes: "", extraLabel: "", extraAmount: "" });
  const lines = person.owed.filter((line) => picked.has(line.id));
  const extraCents = form.extraAmount.trim() ? centsFrom(form.extraAmount) : 0;
  const totalCents = lines.reduce((sum, line) => sum + line.amountCents, 0) + (extraCents ?? 0);
  const toggle = (id: string) => setPicked((before) => {
    const next = new Set(before);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (extraCents === null) return setError("Enter the extra amount as dollars, like 20.00 or -20.00.");
    if (extraCents !== 0 && !form.extraLabel.trim()) return setError("Say what the extra amount is for.");
    const saved = await act({
      action: "pay", staffId: person.id, paidOn: form.paidOn, method: form.method, reference: form.reference, notes: form.notes,
      assignmentIds: lines.filter((line) => line.kind === "event").map((line) => line.id),
      hoursIds: lines.filter((line) => line.kind === "hours").map((line) => line.id),
      extras: extraCents ? [{ label: form.extraLabel, amountCents: extraCents }] : [],
      expectedTotalCents: totalCents,
    }, `Saved. ${person.name} is marked as paid ${usd(totalCents)}.`);
    if (saved) close();
  };
  return (
    <form className="pl-card pl-form" onSubmit={save}>
      <div className="wide">
        {person.owed.map((line) => (
          <label className="pl-row" key={line.id}>
            <input type="checkbox" checked={picked.has(line.id)} onChange={() => toggle(line.id)} />
            <span className="t">{line.label} <small>· {dayLabel(line.date)}</small></span>
            <span className="of-mono">{usd(line.amountCents)}</span>
          </label>
        ))}
      </div>
      <Field label="Extra or taken off (optional)"><Text value={form.extraLabel} onChange={(v) => setForm({ ...form, extraLabel: v })} placeholder="Parking, tip, advance paid back" /></Field>
      <Field label="Extra amount ($, use a minus to take off)"><Text value={form.extraAmount} onChange={(v) => setForm({ ...form, extraAmount: v })} placeholder="20.00" /></Field>
      <Field label="Day you paid"><input type="date" required max={desk.today} value={form.paidOn} onChange={(e) => setForm({ ...form, paidOn: e.target.value })} /></Field>
      <Field label="How you paid"><Text value={form.method} onChange={(v) => setForm({ ...form, method: v })} placeholder="Check, Zelle, cash" /></Field>
      <Field label="Check number or reference"><Text value={form.reference} onChange={(v) => setForm({ ...form, reference: v })} /></Field>
      <Field label="Notes"><Text value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} /></Field>
      <div className="wide pl-actions">
        <button className="pl-btn" disabled={busy || (!lines.length && !extraCents) || totalCents < 0}>Mark {usd(totalCents)} as paid</button>
        <button type="button" className="pl-btn ghost" onClick={close}>Cancel</button>
      </div>
    </form>
  );
}

function Hours({ desk, busy, act, setError }: PanelProps) {
  const blank = { staffId: "", workedOn: desk.today, hours: "", rate: "", note: "", eventId: "" };
  const [form, setForm] = useState(blank);
  const add = async (event: FormEvent) => {
    event.preventDefault();
    const hours = numberFrom(form.hours);
    const rateCents = centsFrom(form.rate);
    if (hours === null) return setError("Enter the hours, like 3.5.");
    if (rateCents === null) return setError("Enter the hourly rate as dollars, like 25.00.");
    if (await act({ action: "addHours", staffId: form.staffId, workedOn: form.workedOn, hours, rateCents, note: form.note, eventId: form.eventId || null }, "Hours saved and added to what is owed.")) {
      setForm({ ...blank, staffId: form.staffId, rate: form.rate });
    }
  };
  return (
    <>
      <h2 className="pl-h3">Waiting for you</h2>
      <div className="pl-card">
        {desk.waiting.length ? desk.waiting.map((row) => <HoursAnswer key={row.id} row={row} desk={desk} busy={busy} act={act} setError={setError} />) : <p className="pl-empty">No hours are waiting.</p>}
      </div>
      {desk.canWrite && desk.people.length ? (
        <>
          <h2 className="pl-h3">Add hours yourself</h2>
          <form className="pl-card pl-form" onSubmit={add}>
            <Field label="Who">
              <select required value={form.staffId} onChange={(e) => setForm({ ...form, staffId: e.target.value })}>
                <option value="">Choose a person</option>
                {desk.people.filter((person) => person.active).map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
              </select>
            </Field>
            <Field label="Day worked"><input type="date" required max={desk.today} value={form.workedOn} onChange={(e) => setForm({ ...form, workedOn: e.target.value })} /></Field>
            <Field label="Hours"><Text value={form.hours} onChange={(v) => setForm({ ...form, hours: v })} placeholder="3.5" /></Field>
            <Field label="Hourly rate ($)"><Text value={form.rate} onChange={(v) => setForm({ ...form, rate: v })} placeholder="25.00" /></Field>
            <Field label="Event (if any)">
              <select value={form.eventId} onChange={(e) => setForm({ ...form, eventId: e.target.value })}>
                <option value="">No event</option>
                {desk.events.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </Field>
            <Field label="Note"><Text value={form.note} onChange={(v) => setForm({ ...form, note: v })} placeholder="Shop prep" /></Field>
            <div className="wide"><button className="pl-btn" disabled={busy || !form.staffId || !form.hours.trim() || !form.rate.trim()}>Add hours</button></div>
          </form>
        </>
      ) : null}
      <h2 className="pl-h3">Answered</h2>
      <div className="pl-card">
        {desk.recentHours.length ? desk.recentHours.map((row) => (
          <div className="pl-row" key={row.id}>
            <span className="t"><strong>{row.staffName}</strong> <small>{hoursText(row)}</small></span>
            <span className="of-mono">{row.payCents === null ? "" : usd(row.payCents)}</span>
            <span className={`pl-tag ${row.status === "declined" ? "bad" : row.paid ? "ok" : ""}`}>{row.status === "declined" ? "Declined" : row.paid ? "Paid" : "Approved"}</span>
          </div>
        )) : <p className="pl-empty">Nothing yet.</p>}
      </div>
    </>
  );
}

const hoursText = (row: HoursRow) => [`${row.hours} hours`, dayLabel(row.workedOn), row.eventName, row.note, row.rateCents === null ? "" : `${usd(row.rateCents)} an hour`].filter(Boolean).join(" · ");

function HoursAnswer({ row, desk, busy, act, setError }: { row: HoursRow } & PanelProps) {
  const [rate, setRate] = useState("");
  const approve = async (event: FormEvent) => {
    event.preventDefault();
    const rateCents = centsFrom(rate);
    if (rateCents === null) return setError("Enter the hourly rate as dollars, like 25.00.");
    await act({ action: "decideHours", id: row.id, decision: "approve", rateCents }, "Hours approved and added to what is owed.");
  };
  return (
    <div className="pl-row">
      <span className="t">
        <strong>{row.staffName}</strong> <small>{hoursText(row)}</small>
        {row.eventHasSetPay ? <small className="pl-warn"> This event already has set pay. Approve only if the hours are on top of it.</small> : null}
      </span>
      {desk.canWrite ? (
        <form className="of-toolbar" style={{ margin: 0 }} onSubmit={approve}>
          <input aria-label={`Hourly rate for ${row.staffName}`} value={rate} onChange={(e) => setRate(e.target.value)} placeholder="$ per hour" inputMode="decimal" size={9} />
          <button className="pl-btn sm" disabled={busy || !rate.trim()}>Approve</button>
          <button type="button" className="pl-btn sm ghost" disabled={busy} onClick={() => void act({ action: "decideHours", id: row.id, decision: "decline" }, "Hours declined.")}>Decline</button>
        </form>
      ) : null}
    </div>
  );
}

function Paid({ desk, busy, act }: Omit<PanelProps, "setError">) {
  const [range, setRange] = useState({ from: `${desk.today.slice(0, 4)}-01-01`, to: desk.today });
  const cancel = async (payment: StaffPayment) => {
    const reason = window.prompt(`Cancel the ${usd(payment.totalCents)} payment to ${payment.staffName}? Everything in it goes back to "owed". Why?`);
    if (reason?.trim()) await act({ action: "void", id: payment.id, reason }, "Payment cancelled. Its lines are owed again.");
  };
  return (
    <>
      <div className="of-toolbar">
        <input type="date" aria-label="From date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        <input type="date" aria-label="To date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
        <a className="pl-btn ghost" href={`/api/admin/payroll?${new URLSearchParams({ csv: "1", ...range })}`} download>Download as a spreadsheet</a>
      </div>
      {!desk.payments.length ? <p className="pl-empty">No payments saved yet.</p> : desk.payments.map((payment) => (
        <section className="pl-card" key={payment.id} style={payment.voidedAt ? { opacity: 0.65 } : undefined}>
          <div className="pl-row">
            <span className="t">
              <strong>{payment.staffName}</strong>{" "}
              <small>{[dayLabel(payment.paidOn), payment.method, payment.reference, payment.notes].filter(Boolean).join(" · ")}</small>
            </span>
            <strong className="of-mono">{usd(payment.totalCents)}</strong>
            {payment.voidedAt ? <span className="pl-tag bad">Cancelled</span> : desk.canWrite ? <button type="button" className="pl-link" disabled={busy} onClick={() => void cancel(payment)}>Cancel</button> : null}
          </div>
          {payment.voidReason ? <p className="pl-intro">Cancelled: {payment.voidReason}</p> : null}
          <details>
            <summary>What it covered</summary>
            {payment.lines.map((line, index) => (
              <div className="pl-row" key={index}><span className="t">{line.label} {line.date ? <small>· {dayLabel(line.date)}</small> : null}</span><span className="of-mono">{usd(line.amountCents)}</span></div>
            ))}
          </details>
        </section>
      ))}
      {desk.payments.length >= 100 ? <p className="pl-intro">Only the newest 100 are shown. The download has them all.</p> : null}
    </>
  );
}
