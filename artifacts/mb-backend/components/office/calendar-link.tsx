"use client";

import { useState } from "react";
import { dayLabel } from "@/components/office/desk-kit";
import type { FeedStatus } from "@/lib/calendar-feeds";

/** Turns on a private link that Google, Apple, or Outlook reads by itself. The link is shown one time. */
export function CalendarLink({ status, link, busy, make, stop }: { status: FeedStatus; link: string | null; busy: boolean; make: () => void; stop: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!link) return;
    await navigator.clipboard.writeText(link).then(() => setCopied(true)).catch(() => setCopied(false));
  };
  return (
    <div className="pl-card">
      {link ? (
        <>
          <p className="pl-intro">Copy this link now. It is shown one time. Anyone who has it can see these events, so keep it private.</p>
          <div className="of-toolbar">
            <input className="of-search" readOnly value={link} aria-label="Calendar link" onFocus={(e) => e.target.select()} />
            <button type="button" className="pl-btn" onClick={() => void copy()}>{copied ? "Copied" : "Copy link"}</button>
          </div>
          <p className="pl-intro">
            Google Calendar: Other calendars, From URL. iPhone: Settings, Calendar, Accounts, Add Subscribed Calendar. Outlook: Add calendar,
            Subscribe from web. New bookings show up by themselves. Google can take up to a day to check again.
          </p>
        </>
      ) : (
        <p className="pl-intro">
          {status.on
            ? `Your link is on since ${dayLabel(status.madeAt)}. ${status.lastReadAt ? `A calendar last read it ${dayLabel(status.lastReadAt)}.` : "No calendar has read it yet."}`
            : "See these events in Google, Apple, or Outlook Calendar. They stay up to date by themselves."}
        </p>
      )}
      <div className="pl-actions">
        {!link ? (
          <button type="button" className="pl-btn" disabled={busy} onClick={() => { if (!status.on || window.confirm("Make a new link? The old one stops working, and you add the new one to your calendar again.")) { setCopied(false); make(); } }}>
            {status.on ? "Make a new link" : "Make my calendar link"}
          </button>
        ) : null}
        {status.on ? <button type="button" className="pl-btn ghost" disabled={busy} onClick={() => { if (window.confirm("Turn the link off? Calendars that use it stop updating.")) stop(); }}>Turn it off</button> : null}
      </div>
    </div>
  );
}
