"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api } from "@/components/planner/ui";

// Shared pieces for the money, pay, crew, reviews, and records desks.

export function usd(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

/** "1,234.5" or "$1,234.50" to whole cents. Blank or unreadable text is null, never zero. */
export function centsFrom(text: string) {
  const clean = text.replace(/[$,\s]/g, "");
  return /^-?(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(clean) ? Math.round(Number(clean) * 100) : null;
}

export function numberFrom(text: string) {
  const clean = text.replace(/[,\s]/g, "");
  return /^(\d+(\.\d*)?|\.\d+)$/.test(clean) ? Number(clean) : null;
}

export function dayLabel(day: string | null) {
  if (!day) return "No date";
  return new Date(`${day.slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** Loads one desk and sends its changes. Every change answers with the fresh desk. */
export function useDesk<T>(path: string) {
  const [desk, setDesk] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (target = path) => {
    try {
      setDesk(await api<T>(target));
      setError("");
    } catch (reason) {
      setError((reason as Error).message);
    }
  }, [path]);

  useEffect(() => { void load(); }, [load]);

  const send = useCallback(async <R = T,>(body: unknown, read: (answer: R) => T = (answer) => answer as unknown as T) => {
    setBusy(true);
    setError("");
    try {
      const answer = await api<R>(path, { body });
      setDesk(read(answer));
      return answer;
    } catch (reason) {
      setError((reason as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  }, [path]);

  return { desk, error, busy, load, send, setError };
}

export function DeskHead({ kicker, title, children }: { kicker: string; title: string; children: ReactNode }) {
  return (
    <header className="pl-hero">
      <div className="pl-k">{kicker}</div>
      <h1>{title}</h1>
      <p className="pl-intro">{children}</p>
    </header>
  );
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="of-stat of-surface">
      <span>{label}</span>
      <strong>{value}</strong>
      {note ? <p>{note}</p> : null}
    </div>
  );
}

export function Tabs<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (id: T) => void }) {
  return (
    <div className="of-seg" role="tablist" aria-label={label}>
      {options.map((option) => (
        <button key={option.id} type="button" role="tab" aria-selected={value === option.id} className={`of-surface${value === option.id ? " is-on" : ""}`} onClick={() => onChange(option.id)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}
