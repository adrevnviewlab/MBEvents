"use client";

import { useRef, useState } from "react";
import { api, Field } from "@/components/planner/ui";
import { DeskHead, useDesk } from "@/components/office/desk-kit";
import type { ExportKind, ImportKind, ImportPlan } from "@/lib/office-data";

type Desk = { imports: ImportKind[]; exports: { kind: ExportKind; label: string }[] };
type Done = { added: number; skipped: number; problems: number };

const names: Record<ImportKind, string> = { clients: "Clients", venues: "Venues", vendors: "Vendors" };
const usedAs: Record<string, string> = {
  name: "name", first: "first name", last: "last name", email: "email", phone: "phone", birthday: "birthday", area: "area", address: "address", address2: "address",
  city: "city", state: "state", zip: "zip", capacity: "capacity", notes: "notes", category: "category", contact: "contact",
};

export function DataDesk() {
  const { desk, error } = useDesk<Desk>("/api/admin/data");
  return (
    <div className="pl">
      <div className="pl-wrap">
        <DeskHead kicker="Business" title="Import and export">
          Bring your clients, venues, and vendors over from another planner, or download your records as a spreadsheet.
        </DeskHead>
        {error && <p className="pl-warn" role="alert">{error}</p>}
        {!desk ? (error ? null : <p className="pl-empty">Loading…</p>) : (
          <>
            {desk.imports.length ? <Importer kinds={desk.imports} /> : null}
            <h2 className="pl-h3">Download a spreadsheet</h2>
            <section className="pl-card">
              <p className="pl-intro">These files hold private client details. Keep them somewhere safe. Each download is written in the audit history.</p>
              <div className="pl-add">
                {desk.exports.map((item) => <a key={item.kind} className="pl-btn ghost" href={`/api/admin/data/export/${item.kind}`} download>{item.label}</a>)}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function Importer({ kinds }: { kinds: ImportKind[] }) {
  const [kind, setKind] = useState<ImportKind>(kinds[0]);
  const [file, setFile] = useState<{ name: string; csv: string } | null>(null);
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const reset = () => { setFile(null); setPlan(null); setError(""); if (picker.current) picker.current.value = ""; };
  const attempt = async (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try { await work(); } catch (reason) { setError((reason as Error).message); } finally { setBusy(false); }
  };
  const choose = (picked: File | undefined) => attempt(async () => {
    setPlan(null);
    setDone(null);
    setFile(null);
    if (!picked) return;
    if (picked.size > 2_000_000) throw new Error("That file is too big. Split it into files under 2 MB.");
    const csv = await picked.text();
    const body = await api<{ plan: ImportPlan }>("/api/admin/data", { body: { action: "preview", kind, csv } });
    setFile({ name: picked.name, csv });
    setPlan(body.plan);
  });
  const run = () => attempt(async () => {
    if (!file) return;
    const result = await api<Done>("/api/admin/data", { body: { action: "import", kind, csv: file.csv } });
    reset();
    setDone(result);
  });

  return (
    <>
      <h2 className="pl-h3">Bring records in</h2>
      <section className="pl-card">
        <p className="pl-intro">
          Save your list as a CSV file (a plain spreadsheet file) with column names in the first row, like Name, Email, Phone. You see what will happen before anything is saved.
          Records you already have are skipped and never changed.
        </p>
        {error && <p className="pl-warn" role="alert">{error}</p>}
        {done ? <p className="pl-intro" role="status"><strong>Done. {done.added} added</strong>, {done.skipped} skipped, {done.problems} left out because of a problem.</p> : null}
        <div className="pl-form">
          <Field label="What is in the file?">
            <select value={kind} disabled={busy} onChange={(e) => { setKind(e.target.value as ImportKind); reset(); setDone(null); }}>{kinds.map((item) => <option key={item} value={item}>{names[item]}</option>)}</select>
          </Field>
          <Field label="CSV file"><input ref={picker} type="file" accept=".csv,text/csv" disabled={busy} onChange={(e) => void choose(e.target.files?.[0])} /></Field>
        </div>
        {plan && file ? (
          <>
            <h3 className="pl-h3">{file.name}: {plan.counts.add} to add, {plan.counts.skip} to skip, {plan.counts.problem} with a problem</h3>
            <p className="pl-intro">
              Columns used: {plan.columns.filter((column) => column.usedAs).map((column) => `${column.heading} (${usedAs[column.usedAs!] ?? column.usedAs})`).join(", ")}.
              {plan.columns.some((column) => !column.usedAs) ? ` Not brought in: ${plan.columns.filter((column) => !column.usedAs).map((column) => column.heading).join(", ")}.` : ""}
            </p>
            <div className="of-table-wrap">
              <table className="pl-admin-table">
                <thead><tr><th>Row</th><th>Name</th><th>Details</th><th>What happens</th></tr></thead>
                <tbody>
                  {plan.lines.map((line) => (
                    <tr key={line.line}>
                      <td>{line.line}</td><td>{line.name}</td><td>{line.detail}</td>
                      <td><span className={`pl-tag ${line.verdict === "add" ? "ok" : line.verdict === "problem" ? "bad" : ""}`}>{line.verdict === "add" ? "Add" : line.verdict === "skip" ? "Skip" : "Problem"}</span> {line.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {plan.lines.length < plan.counts.add + plan.counts.skip + plan.counts.problem ? <p className="pl-intro">Showing the first {plan.lines.length} rows.</p> : null}
            <div className="pl-actions">
              <button type="button" className="pl-btn" disabled={busy || !plan.counts.add} onClick={() => void run()}>{busy ? "Working…" : `Add ${plan.counts.add} ${plan.counts.add === 1 ? names[kind].toLowerCase().slice(0, -1) : names[kind].toLowerCase()}`}</button>
              <button type="button" className="pl-btn ghost" disabled={busy} onClick={reset}>Cancel</button>
            </div>
          </>
        ) : null}
      </section>
    </>
  );
}
