"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Field, Text } from "@/components/planner/ui";
import { centsFrom, dayLabel, DeskHead, numberFrom, Stat, Tabs, usd, useDesk } from "@/components/office/desk-kit";
import type { MoneyBook } from "@/lib/money-book";

const categories = ["advertising", "equipment", "fuel", "insurance", "music", "office", "phone", "rent", "repairs", "software", "taxes", "travel", "other"];
const title = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
const monthLabel = (month: string) => new Date(`${month}-15T12:00:00`).toLocaleDateString("en-US", { month: "short", year: "numeric" });

type Tab = "expense" | "income" | "trip";
type Answer = { id: string | null; book: MoneyBook };

const blankExpense = { id: "", spentOn: "", label: "", payee: "", category: "other", amount: "", method: "", notes: "" };
const blankIncome = { id: "", receivedOn: "", label: "", payer: "", amount: "", method: "", notes: "" };
const blankTrip = { id: "", drivenOn: "", driver: "", fromPlace: "", toPlace: "", purpose: "", miles: "", rate: "", eventId: "" };

export function MoneyBookDesk() {
  const [range, setRange] = useState({ from: "", to: "" });
  const query = new URLSearchParams(Object.entries(range).filter(([, value]) => value)).toString();
  const { desk: book, error, busy, load, send, setError } = useDesk<MoneyBook>(`/api/admin/money${query ? `?${query}` : ""}`);
  const [tab, setTab] = useState<Tab>("expense");
  const [expense, setExpense] = useState(blankExpense);
  const [income, setIncome] = useState(blankIncome);
  const [trip, setTrip] = useState(blankTrip);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [status, setStatus] = useState("");

  const save = (body: unknown) => send<Answer>(body, (answer) => answer.book);
  const csv = (kind: Tab) => `/api/admin/money?${new URLSearchParams({ csv: kind, from: book?.from ?? "", to: book?.to ?? "" })}`;
  const today = book?.today ?? "";

  async function sendReceipt(id: string, file: File) {
    const form = new FormData();
    form.set("file", file);
    const response = await fetch(`/api/admin/money/receipt/${id}`, { method: "POST", body: form, credentials: "same-origin" });
    if (response.ok) return true;
    const answer = (await response.json().catch(() => ({}))) as { error?: string };
    setError(`The expense is saved, but the receipt is not: ${answer.error || "something went wrong."}`);
    return false;
  }

  async function saveExpense(event: FormEvent) {
    event.preventDefault();
    const amountCents = centsFrom(expense.amount);
    if (amountCents === null) return setError("Enter the amount, like 45.00.");
    const { amount: _amount, id, spentOn, ...rest } = expense;
    const saved = await save({ action: "expense", id: id || null, spentOn: spentOn || today, ...rest, amountCents });
    if (!saved) return;
    const file = receipt;
    setExpense(blankExpense);
    setReceipt(null);
    setFileKey((key) => key + 1);
    setStatus("Expense saved.");
    if (file && saved.id && await sendReceipt(saved.id, file)) await load();
  }

  async function saveIncome(event: FormEvent) {
    event.preventDefault();
    const amountCents = centsFrom(income.amount);
    if (amountCents === null) return setError("Enter the amount, like 45.00.");
    const { amount: _amount, id, receivedOn, ...rest } = income;
    if (!await save({ action: "income", id: id || null, receivedOn: receivedOn || today, ...rest, amountCents })) return;
    setIncome(blankIncome);
    setStatus("Income saved.");
  }

  async function saveTrip(event: FormEvent) {
    event.preventDefault();
    const miles = numberFrom(trip.miles);
    if (miles === null) return setError("Enter the miles driven, like 12.5.");
    const rateText = trip.rate || (trip.id || book?.lastRateMills == null ? "" : String(book.lastRateMills / 10));
    const rate = rateText ? numberFrom(rateText) : null;
    if (rateText && rate === null) return setError("Enter the rate in cents per mile, like 70, or leave it blank.");
    const { rate: _rate, miles: _miles, id, drivenOn, eventId, ...rest } = trip;
    if (!await save({ action: "trip", id: id || null, drivenOn: drivenOn || today, ...rest, miles, rateMills: rate === null ? null : Math.round(rate * 10), eventId: eventId || null })) return;
    setTrip(blankTrip);
    setStatus("Trip saved.");
  }

  async function remove(kind: Tab, id: string, label: string) {
    if (!window.confirm(`Remove "${label}"? It leaves the totals. The history keeps a copy.`)) return;
    if (await save({ action: "remove", kind, id })) setStatus("Removed.");
  }

  const preset = (from: string, to: string) => setRange({ from, to });
  const year = Number(today.slice(0, 4));
  const monthEnd = today ? new Date(Date.UTC(year, Number(today.slice(5, 7)), 0)).toISOString().slice(0, 10) : "";
  const widest = Math.max(1, ...(book?.months ?? []).flatMap((month) => [Math.abs(month.inCents), Math.abs(month.outCents)]));

  return (
    <div className="pl">
      <div className="pl-wrap">
        <DeskHead kicker="Finances" title="Money in & out">
          Everything that came in and went out, counted on the day it moved. Client payments, event costs, and staff pay fill in by
          themselves. Add business bills, other income, and trips here.
        </DeskHead>
        {error && <p className="pl-warn" role="alert">{error}</p>}
        {status && !error && <p className="pl-intro" role="status">{status}</p>}
        {!book ? (error ? null : <p className="pl-empty">Loading…</p>) : (
          <>
            <div className="of-toolbar">
              <button type="button" className="pl-btn ghost" onClick={() => preset(`${today.slice(0, 7)}-01`, monthEnd)}>This month</button>
              <button type="button" className="pl-btn ghost" onClick={() => preset(`${year}-01-01`, `${year}-12-31`)}>This year</button>
              <button type="button" className="pl-btn ghost" onClick={() => preset(`${year - 1}-01-01`, `${year - 1}-12-31`)}>Last year</button>
              <input className="of-money-day" type="date" aria-label="From date" value={book.from} onChange={(e) => e.target.value && preset(e.target.value, book.to < e.target.value ? e.target.value : book.to)} />
              <input className="of-money-day" type="date" aria-label="To date" value={book.to} onChange={(e) => e.target.value && preset(book.from > e.target.value ? e.target.value : book.from, e.target.value)} />
            </div>

            <div className="of-stats of-stats-grid" aria-label="Totals">
              <Stat label="Money in" value={usd(book.totals.inCents)} note={`${dayLabel(book.from)} to ${dayLabel(book.to)}`} />
              <Stat label="Money out" value={usd(book.totals.outCents)} note="Bills, event costs, staff pay" />
              <Stat label="What's left" value={usd(book.totals.leftCents)} note="Money in minus money out" />
              <Stat
                label="Miles driven"
                value={book.mileage.miles.toLocaleString("en-US")}
                note={book.mileage.tripsWithoutRate ? `${usd(book.mileage.valueCents)} so far. ${book.mileage.tripsWithoutRate} with no rate.` : `Worth ${usd(book.mileage.valueCents)}. Not in the totals.`}
              />
            </div>

            <div className="pl-card of-table-wrap">
              <table className="pl-admin-table">
                <tbody>
                  <tr><th>Client payments</th><td className="of-mono">{usd(book.totals.clientPaymentsCents)}</td></tr>
                  <tr><th>Refunds</th><td className="of-mono">−{usd(book.totals.refundsCents)}</td></tr>
                  <tr><th>Other income</th><td className="of-mono">{usd(book.totals.otherIncomeCents)}</td></tr>
                  <tr><th>Business expenses</th><td className="of-mono">−{usd(book.totals.officeExpensesCents)}</td></tr>
                  <tr><th>Event costs</th><td className="of-mono">−{usd(book.totals.eventCostsCents)}</td></tr>
                  <tr><th>Staff pay</th><td className="of-mono">−{usd(book.totals.staffPayCents)}</td></tr>
                </tbody>
              </table>
              <p className="pl-intro">
                Event costs count on the event date and are added inside each event. Staff pay counts on the day you record it under{" "}
                <a href="/admin/payroll">Staff pay</a>. This is a working record, not tax advice.
              </p>
            </div>

            {book.months.length ? (
              <div className="pl-card of-table-wrap">
                <h2>Month by month</h2>
                <table className="pl-admin-table of-money-months">
                  <thead><tr><th>Month</th><th>In</th><th>Out</th><th>Left</th></tr></thead>
                  <tbody>
                    {book.months.map((month) => (
                      <tr key={month.month}>
                        <td>{monthLabel(month.month)}</td>
                        <td><span className="of-money-bar is-in" style={{ width: `${(Math.max(0, month.inCents) / widest) * 100}%` }} aria-hidden /><span className="of-mono">{usd(month.inCents)}</span></td>
                        <td><span className="of-money-bar is-out" style={{ width: `${(Math.max(0, month.outCents) / widest) * 100}%` }} aria-hidden /><span className="of-mono">{usd(month.outCents)}</span></td>
                        <td className="of-mono">{usd(month.inCents - month.outCents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            <Tabs
              label="Money lists"
              value={tab}
              onChange={(next) => { setTab(next); setStatus(""); setError(""); }}
              options={[{ id: "expense", label: "Expenses" }, { id: "income", label: "Other income" }, { id: "trip", label: "Trips & miles" }]}
            />

            {tab === "expense" ? (
              <>
                {book.canWrite ? (
                  <form id="money-form" className="pl-card pl-form" onSubmit={saveExpense}>
                    <Field label="Day"><input type="date" required value={expense.spentOn || today} onChange={(e) => setExpense({ ...expense, spentOn: e.target.value })} /></Field>
                    <Field label="Amount ($)"><Text value={expense.amount} onChange={(v) => setExpense({ ...expense, amount: v })} placeholder="45.00" /></Field>
                    <Field label="What was it for"><Text value={expense.label} onChange={(v) => setExpense({ ...expense, label: v })} placeholder="Speaker cable" /></Field>
                    <Field label="Type">
                      <select value={expense.category} onChange={(e) => setExpense({ ...expense, category: e.target.value })}>
                        {categories.map((item) => <option key={item} value={item}>{title(item)}</option>)}
                      </select>
                    </Field>
                    <Field label="Paid to"><Text value={expense.payee} onChange={(v) => setExpense({ ...expense, payee: v })} /></Field>
                    <Field label="How paid"><Text value={expense.method} onChange={(v) => setExpense({ ...expense, method: v })} placeholder="Card, cash, check" /></Field>
                    <Field label="Notes" wide><Text value={expense.notes} onChange={(v) => setExpense({ ...expense, notes: v })} /></Field>
                    <Field label="Receipt (photo or PDF)" wide>
                      <input key={fileKey} type="file" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf" onChange={(e) => setReceipt(e.target.files?.[0] ?? null)} />
                    </Field>
                    <div className="wide pl-actions">
                      <button className="pl-btn" disabled={busy || !expense.label.trim() || !expense.amount.trim()}>{expense.id ? "Save changes" : "Add expense"}</button>
                      {expense.id ? <button type="button" className="pl-btn ghost" onClick={() => setExpense(blankExpense)}>Stop editing</button> : null}
                    </div>
                  </form>
                ) : null}
                <p className="pl-intro">A cost that belongs to one event goes inside that event, so it shows in the event&apos;s profit.</p>
                {book.categories.length ? <p className="pl-intro">{book.categories.map((row) => `${title(row.category)} ${usd(row.cents)}`).join(" · ")}</p> : null}
                <List
                  csv={csv("expense")}
                  empty="No business expenses in this period."
                  head={["Day", "What", "Type", "Amount", "Receipt", ""]}
                  rows={book.expenses.map((row) => ({
                    id: row.id,
                    cells: [
                      dayLabel(row.spentOn),
                      <span key="what"><strong>{row.label}</strong>{[row.payee, row.method, row.notes].filter(Boolean).length ? <small> · {[row.payee, row.method, row.notes].filter(Boolean).join(" · ")}</small> : null}</span>,
                      title(row.category),
                      <span key="amount" className="of-mono">{usd(row.amountCents)}</span>,
                      row.hasReceipt ? <a key="receipt" href={`/api/admin/money/receipt/${row.id}`}>Open</a> : "None",
                    ],
                    edit: book.canWrite ? () => setExpense({ id: row.id, spentOn: row.spentOn, label: row.label, payee: row.payee, category: row.category, amount: (row.amountCents / 100).toFixed(2), method: row.method, notes: row.notes }) : undefined,
                    remove: book.canWrite ? () => void remove("expense", row.id, row.label) : undefined,
                  }))}
                />
              </>
            ) : null}

            {tab === "income" ? (
              <>
                {book.canWrite ? (
                  <form id="money-form" className="pl-card pl-form" onSubmit={saveIncome}>
                    <Field label="Day"><input type="date" required value={income.receivedOn || today} onChange={(e) => setIncome({ ...income, receivedOn: e.target.value })} /></Field>
                    <Field label="Amount ($)"><Text value={income.amount} onChange={(v) => setIncome({ ...income, amount: v })} placeholder="150.00" /></Field>
                    <Field label="What was it for"><Text value={income.label} onChange={(v) => setIncome({ ...income, label: v })} placeholder="Rented out lights" /></Field>
                    <Field label="From"><Text value={income.payer} onChange={(v) => setIncome({ ...income, payer: v })} /></Field>
                    <Field label="How paid"><Text value={income.method} onChange={(v) => setIncome({ ...income, method: v })} placeholder="Card, cash, check" /></Field>
                    <Field label="Notes"><Text value={income.notes} onChange={(v) => setIncome({ ...income, notes: v })} /></Field>
                    <div className="wide pl-actions">
                      <button className="pl-btn" disabled={busy || !income.label.trim() || !income.amount.trim()}>{income.id ? "Save changes" : "Add income"}</button>
                      {income.id ? <button type="button" className="pl-btn ghost" onClick={() => setIncome(blankIncome)}>Stop editing</button> : null}
                    </div>
                  </form>
                ) : null}
                <p className="pl-intro">Only money that is not from a booked event. Client payments are already counted above.</p>
                <List
                  csv={csv("income")}
                  empty="No other income in this period."
                  head={["Day", "What", "From", "Amount", ""]}
                  rows={book.income.map((row) => ({
                    id: row.id,
                    cells: [
                      dayLabel(row.receivedOn),
                      <span key="what"><strong>{row.label}</strong>{[row.method, row.notes].filter(Boolean).length ? <small> · {[row.method, row.notes].filter(Boolean).join(" · ")}</small> : null}</span>,
                      row.payer || "—",
                      <span key="amount" className="of-mono">{usd(row.amountCents)}</span>,
                    ],
                    edit: book.canWrite ? () => setIncome({ id: row.id, receivedOn: row.receivedOn, label: row.label, payer: row.payer, amount: (row.amountCents / 100).toFixed(2), method: row.method, notes: row.notes }) : undefined,
                    remove: book.canWrite ? () => void remove("income", row.id, row.label) : undefined,
                  }))}
                />
              </>
            ) : null}

            {tab === "trip" ? (
              <>
                {book.canWrite ? (
                  <form id="money-form" className="pl-card pl-form" onSubmit={saveTrip}>
                    <Field label="Day"><input type="date" required value={trip.drivenOn || today} onChange={(e) => setTrip({ ...trip, drivenOn: e.target.value })} /></Field>
                    <Field label="Miles"><Text value={trip.miles} onChange={(v) => setTrip({ ...trip, miles: v })} placeholder="12.5" /></Field>
                    <Field label="From"><Text value={trip.fromPlace} onChange={(v) => setTrip({ ...trip, fromPlace: v })} placeholder="Shop" /></Field>
                    <Field label="To"><Text value={trip.toPlace} onChange={(v) => setTrip({ ...trip, toPlace: v })} placeholder="Venue" /></Field>
                    <Field label="Driver"><Text value={trip.driver} onChange={(v) => setTrip({ ...trip, driver: v })} /></Field>
                    <Field label="Rate (cents per mile)">
                      <Text value={trip.rate} onChange={(v) => setTrip({ ...trip, rate: v })} placeholder={!trip.id && book.lastRateMills != null ? `${book.lastRateMills / 10} (last used)` : "Leave blank if you don't know"} />
                    </Field>
                    <Field label="Event (if any)">
                      <select value={trip.eventId} onChange={(e) => setTrip({ ...trip, eventId: e.target.value })}>
                        <option value="">No event</option>
                        {trip.eventId && !book.events.some((item) => item.id === trip.eventId) ? <option value={trip.eventId}>The event already on this trip</option> : null}
                        {book.events.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                      </select>
                    </Field>
                    <Field label="Why"><Text value={trip.purpose} onChange={(v) => setTrip({ ...trip, purpose: v })} placeholder="Load-in" /></Field>
                    <div className="wide pl-actions">
                      <button className="pl-btn" disabled={busy || !trip.miles.trim() || !trip.toPlace.trim()}>{trip.id ? "Save changes" : "Add trip"}</button>
                      {trip.id ? <button type="button" className="pl-btn ghost" onClick={() => setTrip(blankTrip)}>Stop editing</button> : null}
                    </div>
                  </form>
                ) : null}
                <p className="pl-intro">Use the mileage rate your accountant gives you. Fuel you paid for is an expense, so miles are shown on their own and never added on top.</p>
                <List
                  csv={csv("trip")}
                  empty="No trips in this period."
                  head={["Day", "Trip", "Miles", "Value", ""]}
                  rows={book.trips.map((row) => ({
                    id: row.id,
                    cells: [
                      dayLabel(row.drivenOn),
                      <span key="trip"><strong>{[row.fromPlace, row.toPlace].filter(Boolean).join(" to ")}</strong>{[row.eventName, row.purpose, row.driver].filter(Boolean).length ? <small> · {[row.eventName, row.purpose, row.driver].filter(Boolean).join(" · ")}</small> : null}</span>,
                      <span key="miles" className="of-mono">{row.miles}</span>,
                      <span key="value" className="of-mono">{row.valueCents === null ? "No rate" : usd(row.valueCents)}</span>,
                    ],
                    edit: book.canWrite ? () => setTrip({ id: row.id, drivenOn: row.drivenOn, driver: row.driver, fromPlace: row.fromPlace, toPlace: row.toPlace, purpose: row.purpose, miles: String(row.miles), rate: row.rateMills === null ? "" : String(row.rateMills / 10), eventId: row.eventId ?? "" }) : undefined,
                    remove: book.canWrite ? () => void remove("trip", row.id, row.toPlace) : undefined,
                  }))}
                />
              </>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function List({ csv, empty, head, rows }: {
  csv: string;
  empty: string;
  head: string[];
  rows: { id: string; cells: ReactNode[]; edit?: () => void; remove?: () => void }[];
}) {
  if (!rows.length) return <p className="pl-empty">{empty}</p>;
  const edit = (run: () => void) => {
    run();
    document.getElementById("money-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  return (
    <div className="pl-card of-table-wrap">
      <table className="pl-admin-table">
        <thead><tr>{head.map((name, index) => <th key={index}>{name}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {row.cells.map((cell, index) => <td key={index}>{cell}</td>)}
              <td>
                {row.edit ? <button type="button" className="pl-link" onClick={() => edit(row.edit!)}>Edit</button> : null}
                {row.remove ? <> <button type="button" className="pl-link" onClick={row.remove}>Remove</button></> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="pl-intro">
        <a href={csv} download>Download as a spreadsheet</a>
        {rows.length >= 500 ? " · Only the newest 500 are shown here. The download has them all." : ""}
      </p>
    </div>
  );
}
