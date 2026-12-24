"use client";

import { useEffect, useState } from "react";
import { api } from "@/components/planner/ui";

type DeskItem = {
  id: string;
  label: string;
  detail: string;
  href: string;
  tone?: "default" | "urgent" | "warn";
};

type OwnerDesk = {
  counts: {
    newLeads: number;
    upcoming: number;
    activeHolds: number;
    unsignedContracts: number;
    depositsDue: number;
    overdueBalances: number;
    urgentTasks: number;
  };
  newLeads: DeskItem[];
  upcoming: DeskItem[];
};

type TodayBoard = {
  todaysEvents: DeskItem[];
  overdueFollowUps: DeskItem[];
  tasksDueToday: DeskItem[];
  consultations: DeskItem[];
  quotesPayments: DeskItem[];
  readinessWarnings: DeskItem[];
};

type Todo = DeskItem & { tag: string; kind: "event" | "urgent" | "money" | "warn" | "plain" };

const OFFICE_ZONE = "America/New_York";

function greetingFor(date: Date) {
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: OFFICE_ZONE, hour: "numeric", hourCycle: "h23" }).format(date));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** "17:00" reads as "5:00 PM"; anything else is left alone. */
function clock(part: string) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(part);
  if (!match) return part;
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? "AM" : "PM"}`;
}

/** Stored keys such as "new_lead" read as "New lead". */
function plain(part: string) {
  if (part === "tentative") return "Not confirmed yet";
  if (/^[a-z]+(_[a-z]+)+$/.test(part) || /^(tentative|confirmed|canceled|completed)$/.test(part)) {
    const words = part.replaceAll("_", " ");
    return words[0].toUpperCase() + words.slice(1);
  }
  return clock(part);
}

function tidy(detail: string) {
  return detail.split(" · ").map(plain).join(" · ");
}

/** Pulls "Dec 26, 2026" off the front of a detail line so the date can stand on its own. */
function splitDate(detail: string) {
  const parts = detail.split(" · ");
  const match = /^([A-Z][a-z]{2}) (\d{1,2}), \d{4}$/.exec(parts[0] ?? "");
  if (!match) return { month: "", day: "", rest: tidy(detail) };
  return { month: match[1], day: match[2], rest: parts.slice(1).map(plain).join(" · ") };
}

function todoList(today: TodayBoard): Todo[] {
  const list: Todo[] = [];
  for (const item of today.todaysEvents) list.push({ ...item, tag: "Event today", kind: "event" });
  for (const item of today.overdueFollowUps) list.push({ ...item, tag: "Overdue", kind: "urgent" });
  for (const item of today.quotesPayments) {
    if (item.id.startsWith("pay-")) list.push({ ...item, tag: "Payment past due", kind: "urgent" });
    else if (item.id.startsWith("dep-")) list.push({ ...item, tag: "Deposit due", kind: "money" });
    else if (item.id.startsWith("doc-")) list.push({ ...item, tag: "Contract to sign", kind: "warn" });
    else list.push({ ...item, tag: "Quote to follow up", kind: "warn" });
  }
  for (const item of today.tasksDueToday) list.push({ ...item, tag: "Due today", kind: "warn" });
  for (const item of today.readinessWarnings) list.push({ ...item, tag: "Not ready yet", kind: "warn" });
  for (const item of today.consultations) list.push({ ...item, tag: "Call booked", kind: "plain" });
  return list;
}

function Step({ href, count, label, hint, alert }: { href: string; count: number | undefined; label: string; hint: string; alert?: boolean }) {
  return (
    <li>
      <a className={`of-flow-step${alert && count ? " is-alert" : ""}${count ? "" : " is-zero"}`} href={href}>
        <strong>{count ?? "…"}</strong>
        <span>{label}</span>
        <small>{hint}</small>
      </a>
    </li>
  );
}

export function OfficeHome() {
  const [desk, setDesk] = useState<OwnerDesk | null>(null);
  const [today, setToday] = useState<TodayBoard | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [hello, setHello] = useState("Welcome");
  const [dateLine, setDateLine] = useState("");
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const now = new Date();
    setHello(greetingFor(now));
    setDateLine(now.toLocaleDateString("en-US", { timeZone: OFFICE_ZONE, weekday: "long", month: "long", day: "numeric" }));
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([api<OwnerDesk>("/api/admin/desk"), api<TodayBoard>("/api/admin/today")])
      .then(([deskBody, todayBody]) => {
        if (!alive) return;
        setDesk(deskBody);
        setToday(todayBody);
        setError("");
      })
      .catch((reason: Error) => {
        if (alive) setError(reason.message || "Could not load the home screen.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const c = desk?.counts;
  const todos = today ? todoList(today) : [];
  const shown = showAll ? todos : todos.slice(0, 8);
  const brandNew = !!desk && !desk.upcoming.length && !desk.newLeads.length && !todos.length;

  return (
    <div className="of-home">
      <header className="of-home-head">
        <div>
          <p className="of-home-date">{dateLine || "\u00a0"}</p>
          <h1>{hello}</h1>
        </div>
        <div className="of-home-actions">
          <a className="of-btn is-primary" href="/admin/planner">New event</a>
          <a className="of-btn" href="/admin/leads">See leads</a>
          <a className="of-btn" href="/admin/calendar">Open calendar</a>
        </div>
      </header>

      {error ? <p className="of-state of-state-error" role="alert">{error}</p> : null}

      <section className="of-flow" aria-labelledby="of-flow-title">
        <h2 id="of-flow-title">Where every booking stands</h2>
        <ol>
          <Step href="/admin/leads" count={c?.newLeads} label="New leads" hint="Asked in the last 7 days. Reply first." />
          <Step href="/admin/calendar" count={c?.activeHolds} label="Dates on hold" hint="Saved for a client, not booked yet." />
          <Step href="/admin/proposals" count={c?.unsignedContracts} label="Contracts to sign" hint="Sent and waiting on a signature." />
          <Step href="/admin/payments" count={c?.depositsDue} label="Deposits due" hint="Booked, first payment not in." />
          <Step href="/admin/calendar" count={c?.upcoming} label="Events coming up" hint="On the calendar from today on." />
          <Step href="/admin/payments" count={c?.overdueBalances} label="Payments past due" hint="Money that should be here already." alert />
        </ol>
      </section>

      {brandNew ? (
        <section className="of-start" aria-labelledby="of-start-title">
          <h2 id="of-start-title">Start here</h2>
          <p>The office is empty. These three steps put your business in it.</p>
          <ol>
            <li><a href="/admin/data"><strong>Bring in your clients, venues, and vendors</strong><small>Upload the spreadsheet from your old system. Nothing is overwritten.</small></a></li>
            <li><a href="/admin/planner"><strong>Add your booked events</strong><small>Each one gets a calendar date and a planning page for the client.</small></a></li>
            <li><a href="/admin/staff"><strong>Add your DJs and crew</strong><small>So you can put people on events and see who is free.</small></a></li>
          </ol>
        </section>
      ) : null}

      <div className="of-home-cols">
        <section className="of-home-card" aria-labelledby="of-todo-title">
          <div className="of-home-card-head">
            <h2 id="of-todo-title">Needs you today{todos.length ? <span className="of-home-count">{todos.length}</span> : null}</h2>
            <a href="/admin/tasks">All tasks</a>
          </div>
          {loading ? <p className="of-home-empty" role="status">Loading…</p> : null}
          {!loading && !todos.length && !error ? (
            <p className="of-home-empty">Nothing needs you today. You are caught up.</p>
          ) : null}
          <ul className="of-todo">
            {shown.map((item) => (
              <li key={`${item.tag}-${item.id}`}>
                <a href={item.href}>
                  <span className={`of-tag is-${item.kind}`}>{item.tag}</span>
                  <span className="of-todo-text">
                    <strong>{item.label}</strong>
                    <small>{tidy(item.detail)}</small>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {todos.length > 8 && !showAll ? (
            <button type="button" className="of-home-more" onClick={() => setShowAll(true)}>Show all {todos.length}</button>
          ) : null}
        </section>

        <div className="of-home-side">
          <section className="of-home-card" aria-labelledby="of-next-title">
            <div className="of-home-card-head">
              <h2 id="of-next-title">Next events</h2>
              <a href="/admin/calendar">Calendar</a>
            </div>
            {desk && !desk.upcoming.length ? <p className="of-home-empty">No events booked yet.</p> : null}
            <ul className="of-next">
              {(desk?.upcoming ?? []).slice(0, 6).map((item) => {
                const when = splitDate(item.detail);
                return (
                  <li key={item.id}>
                    <a href={item.href}>
                      <span className="of-next-date" aria-hidden={!when.day}>
                        <small>{when.month || "No"}</small>
                        <strong>{when.day || "date"}</strong>
                      </span>
                      <span className="of-todo-text">
                        <strong>{item.label}</strong>
                        <small>{when.rest}</small>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="of-home-card" aria-labelledby="of-leads-title">
            <div className="of-home-card-head">
              <h2 id="of-leads-title">Newest leads</h2>
              <a href="/admin/leads">All leads</a>
            </div>
            {desk && !desk.newLeads.length ? <p className="of-home-empty">No new leads this week.</p> : null}
            <ul className="of-todo">
              {(desk?.newLeads ?? []).slice(0, 5).map((item) => (
                <li key={item.id}>
                  <a href={item.href}>
                    <span className="of-todo-text">
                      <strong>{item.label}</strong>
                      <small>{tidy(item.detail)}</small>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
