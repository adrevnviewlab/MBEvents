import { assertCan, type Role } from "@/lib/authz";
import { businessTimezoneOrDefault } from "@/lib/business-settings";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";

// Input rules shared by the money, pay, time off, and records desks.

export type OfficeActor = { email: string; userId: string | null; role: Role; ip?: string };

export function database() {
  if (!env.DB) throw new AppError("The database is not configured.", 503);
  return env.DB;
}

export function assertOffice(role: Role, permission: string) {
  assertCan(role, "office.access");
  assertCan(role, permission);
}

export function clip(value: string | null | undefined, max: number) {
  return (value ?? "").trim().slice(0, max);
}

export function requireId(value: string | null | undefined, label: string) {
  const id = (value ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new AppError(`${label} was not found.`, 404);
  return id;
}

export function isDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= "1900-01-01";
}

export function requireDay(value: string | null | undefined, label: string) {
  const day = (value ?? "").trim();
  if (!isDay(day)) throw new AppError(`Choose ${label}.`, 400);
  return day;
}

/** Whole cents above zero, small enough for the integer columns. */
export function requireCents(value: number, label: string) {
  if (!Number.isInteger(value) || value <= 0 || value > 100_000_000) throw new AppError(`Enter ${label} above $0.`, 400);
  return value;
}

/** Today in the business timezone, as YYYY-MM-DD. */
export async function officeToday() {
  const timeZone = await businessTimezoneOrDefault();
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** A from/to range. A blank side fills in the start or end of the year. */
export async function periodOrYear(from?: string | null, to?: string | null) {
  const start = from ? requireDay(from, "a real start date") : null;
  const end = to ? requireDay(to, "a real end date") : null;
  const year = (await officeToday()).slice(0, 4);
  return ordered(start ?? `${(end ?? year).slice(0, 4)}-01-01`, end ?? `${start && start.slice(0, 4) > year ? start.slice(0, 4) : year}-12-31`);
}

function ordered(start: string, end: string) {
  if (end < start) throw new AppError("The end date must be on or after the start date.", 400);
  return { from: start, to: end };
}
