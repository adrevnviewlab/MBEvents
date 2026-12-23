"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Section } from "@/components/planner/ui";
import { CalendarLink } from "@/components/office/calendar-link";
import { dayLabel, numberFrom, usd, useDesk } from "@/components/office/desk-kit";
import type { FeedStatus } from "@/lib/calendar-feeds";
import type { OwnPay } from "@/lib/payroll";

type TimeOffRow = { id: string; startsOn: string; endsOn: string; reason: string; status: string; reopened: boolean; officeNote: string };
type Desk = {
  pay: OwnPay;
  timeOff: TimeOffRow[];
  news: { id: string; title: string; body: string; postedAt: string }[];
  calendar: FeedStatus;
  link?: string;
};

const timeOffLabel = (row: TimeOffRow) => (row.reopened || row.status === "withdrawn" ? "Taken back" : row.status === "waiting" ? "Waiting for the office" : row.status === "approved" ? "Approved" : "Not approved");
const hoursLabel = (row: OwnPay["hours"][number]) => (row.paid ? "Paid" : row.status === "waiting" ? "Waiting for the office" : row.status === "approved" ? "Approved" : "Not approved");
const tone = (status: string) => (status === "approved" ? "ok" : status === "declined" ? "bad" : "");

/** A staff member's own news, time off, hours, pay, and calendar link. Their events sit right under the news. */
export function StaffDesk({ children }: { children: ReactNode }) {
  const { desk, error, busy, send, setError } = useDesk<Desk>("/api/staff/desk");
  const [off, setOff] = useState({ startsOn: "", endsOn: "", reason: "" });
  const [work, setWork] = useState({ workedOn: "", hours: "", note: "", eventId: "" });

  // Events never wait for this desk, and still show if it fails.
  if (!desk) return <>{error ? <p className="pl-warn" role="alert">{error}</p> : null}{children}</>;
  const { pay } = desk;

  const askOff = async (event: FormEvent) => {
    event.preventDefault();
    if (await send({ action: "askTimeOff", startsOn: off.startsOn, endsOn: off.endsOn || undefined, reason: off.reason })) setOff({ startsOn: "", endsOn: "", reason: "" });
  };
  const sendHours = async (event: FormEvent) => {
    event.preventDefault();
    const hours = numberFrom(work.hours);
    if (hours === null) return setError("Enter the hours, like 3.5.");
    if (await send({ action: "sendHours", workedOn: work.workedOn || pay.today, hours, note: work.note, eventId: work.eventId || null })) setWork({ workedOn: "", hours: "", note: "", eventId: "" });
  };

  return (
    <>
      {error && <p className="pl-warn" role="alert">{error}</p>}
      <nav className="pl-add" aria-label="On this page">
        <a className="pl-link" href="#my-events">My events</a>
        <a className="pl-link" href="#time-off">Time off</a>
        <a className="pl-link" href="#hours">Hours</a>
        {pay.visible ? <a className="pl-link" href="#pay">Pay</a> : null}
        <a className="pl-link" href="#calendar">Calendar</a>
      </nav>
      {desk.news.length ? (
        <Section eyebrow="From the office" title="News">
          {desk.news.map((item) => (
            <div className="pl-card" key={item.id}>
              <strong>{item.title}</strong> <small>{dayLabel(item.postedAt)}</small>
              {item.body ? <p className="pl-intro" style={{ whiteSpace: "pre-wrap" }}>{item.body}</p> : null}
            </div>
          ))}
        </Section>
      ) : null}

      <div id="my-events">{children}</div>

      <div id="time-off" />
      <Section eyebrow="Availability" title="Ask for time off" intro="The office answers here. The days are only blocked after they say yes.">
        <form className="pl-card pl-form" onSubmit={askOff}>
          <label className="pl-field"><span>First day off</span><input type="date" required min={pay.today} value={off.startsOn} onChange={(e) => setOff({ ...off, startsOn: e.target.value })} /></label>
          <label className="pl-field"><span>Last day off (blank for one day)</span><input type="date" min={off.startsOn || pay.today} value={off.endsOn} onChange={(e) => setOff({ ...off, endsOn: e.target.value })} /></label>
          <label className="pl-field wide"><span>Reason (optional)</span><input value={off.reason} onChange={(e) => setOff({ ...off, reason: e.target.value })} /></label>
          <div className="wide"><button className="pl-btn" disabled={busy || !off.startsOn}>Ask the office</button></div>
        </form>
        {desk.timeOff.length ? (
          <div className="pl-card">
            {desk.timeOff.map((row) => (
              <div className="pl-row" key={row.id}>
                <span className="t">
                  {row.startsOn === row.endsOn ? dayLabel(row.startsOn) : `${dayLabel(row.startsOn)} to ${dayLabel(row.endsOn)}`}{" "}
                  <small>{[row.reason, row.officeNote && `Office: ${row.officeNote}`].filter(Boolean).join(" · ")}</small>
                </span>
                <span className={`pl-tag ${row.reopened ? "" : tone(row.status)}`}>{timeOffLabel(row)}</span>
                {row.status === "waiting" || (row.status === "approved" && !row.reopened && row.endsOn >= pay.today)
                  ? <button type="button" className="pl-link" disabled={busy} onClick={() => void send({ action: "withdrawTimeOff", id: row.id })}>Take back</button>
                  : null}
              </div>
            ))}
          </div>
        ) : null}
      </Section>

      <div id="hours" />
      <Section eyebrow="Hours" title="Send your hours" intro="For work that is paid by the hour. The office checks them first.">
        <form className="pl-card pl-form" onSubmit={sendHours}>
          <label className="pl-field"><span>Day worked</span><input type="date" required max={pay.today} value={work.workedOn || pay.today} onChange={(e) => setWork({ ...work, workedOn: e.target.value })} /></label>
          <label className="pl-field"><span>Hours</span><input required inputMode="decimal" placeholder="3.5" value={work.hours} onChange={(e) => setWork({ ...work, hours: e.target.value })} /></label>
          <label className="pl-field"><span>Event (if any)</span>
            <select value={work.eventId} onChange={(e) => setWork({ ...work, eventId: e.target.value })}>
              <option value="">No event</option>
              {pay.events.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <label className="pl-field"><span>What you did</span><input value={work.note} onChange={(e) => setWork({ ...work, note: e.target.value })} /></label>
          <div className="wide"><button className="pl-btn" disabled={busy || !work.hours.trim()}>Send hours</button></div>
        </form>
        {pay.hours.length ? (
          <div className="pl-card">
            {pay.hours.map((row) => (
              <div className="pl-row" key={row.id}>
                <span className="t">{row.hours} hours <small>{[dayLabel(row.workedOn), row.eventName, row.note].filter(Boolean).join(" · ")}</small></span>
                {row.payCents === null ? null : <span>{usd(row.payCents)}</span>}
                <span className={`pl-tag ${tone(row.status)}`}>{hoursLabel(row)}</span>
                {row.status === "waiting" ? <button type="button" className="pl-link" disabled={busy} onClick={() => void send({ action: "removeHours", id: row.id })}>Remove</button> : null}
              </div>
            ))}
          </div>
        ) : null}
      </Section>

      {pay.visible ? (
        <div id="pay">
        <Section eyebrow="Pay" title="Your pay" intro="What the office has recorded for you. Ask them if something looks wrong.">
          <div className="pl-card">
            <h3 className="pl-h3">Owed to you: {usd(pay.owed.reduce((sum, line) => sum + line.amountCents, 0))}</h3>
            {pay.owed.map((line) => <PayLine key={line.id} label={line.label} date={line.date} amountCents={line.amountCents} />)}
            {pay.comingUp.length ? <h3 className="pl-h3">Coming up</h3> : null}
            {pay.comingUp.map((line) => <PayLine key={line.id} label={line.label} date={line.date} amountCents={line.amountCents} />)}
            {pay.paid.length ? <h3 className="pl-h3">Paid</h3> : null}
            {pay.paid.map((payment) => (
              <details key={payment.id}>
                <summary>{dayLabel(payment.paidOn)} · {usd(payment.totalCents)}{payment.method ? ` · ${payment.method}` : ""}</summary>
                {payment.lines.map((line, index) => <PayLine key={index} label={line.label} date={line.date} amountCents={line.amountCents} />)}
              </details>
            ))}
          </div>
        </Section>
        </div>
      ) : null}

      <div id="calendar" />
      <Section eyebrow="Calendar" title="Your events on your phone">
        <CalendarLink status={desk.calendar} link={desk.link ?? null} busy={busy} make={() => void send({ action: "makeCalendar" })} stop={() => void send({ action: "stopCalendar" })} />
      </Section>
    </>
  );
}

function PayLine({ label, date, amountCents }: { label: string; date: string | null; amountCents: number }) {
  return <div className="pl-row"><span className="t">{label} {date ? <small>· {dayLabel(date)}</small> : null}</span><span>{usd(amountCents)}</span></div>;
}
