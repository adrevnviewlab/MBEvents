"use client";

import { CalendarLink } from "@/components/office/calendar-link";
import { useDesk } from "@/components/office/desk-kit";
import type { FeedStatus } from "@/lib/calendar-feeds";

export function OfficeCalendarLink() {
  const { desk, error, busy, send } = useDesk<FeedStatus & { link?: string | null }>("/api/admin/calendar-feed");
  return (
    <details className="of-cal-link">
      <summary>Show these events in Google, Apple, or Outlook Calendar</summary>
      {error && <p className="pl-warn" role="alert">{error}</p>}
      {desk ? <CalendarLink status={desk} link={desk.link ?? null} busy={busy} make={() => void send({ action: "make" })} stop={() => void send({ action: "stop" })} /> : null}
    </details>
  );
}
