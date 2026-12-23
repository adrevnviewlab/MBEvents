"use client";

import { useEffect, useState } from "react";
import { api } from "@/components/planner/ui";
import { dayLabel } from "@/components/office/desk-kit";

type Birthday = { id: string; name: string; email: string; phone: string; on: string; turning: number; inDays: number };

/** Client birthdays in the next weeks. Stays hidden when there are none. */
export function BirthdayList() {
  const [rows, setRows] = useState<Birthday[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ birthdays: Birthday[] }>("/api/admin/clients/birthdays").then((body) => setRows(body.birthdays)).catch((reason: Error) => setError(reason.message));
  }, []);
  if (error) return <p className="of-state of-state-error" role="alert">Birthdays did not load. {error}</p>;
  if (!rows.length) return null;
  return (
    <section className="of-panel">
      <div className="of-panel-head"><h2>Birthdays coming up</h2></div>
      {rows.map((row) => (
        <a className="of-queue-row" href={`/admin/clients/${row.id}`} key={row.id}>
          <strong>{row.name}</strong>
          <small>{dayLabel(row.on)} · turns {row.turning} · {row.inDays === 0 ? "today" : row.inDays === 1 ? "tomorrow" : `in ${row.inDays} days`}{row.phone || row.email ? ` · ${row.phone || row.email}` : ""}</small>
        </a>
      ))}
    </section>
  );
}
