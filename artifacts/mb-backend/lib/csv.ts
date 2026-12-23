import { AppError } from "@/lib/errors";

// Spreadsheet files in and out. Excel and Google Sheets run cells that start with = + - or @,
// and names or notes can come from outside the office, so those cells are written as plain text.

export type CsvCell = string | number | boolean | null | undefined;

const riskyStart = /^[=+\-@\t\r]/;
const plainNumber = /^[+-]?[\d\s().,-]+$/;

function cell(value: CsvCell) {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && riskyStart.test(text) && !plainNumber.test(text)) text = `'${text}`;
  return /[",\r\n;]/.test(text) || text !== text.trim() ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(header: string[], rows: CsvCell[][]) {
  return [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}

export function csvResponse(filename: string, body: string) {
  // The byte order mark makes Excel read accents correctly.
  return new Response(`\uFEFF${body}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename.replace(/[^\w.-]/g, "-")}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export const dollarsText = (cents: number | null | undefined) => (cents === null || cents === undefined ? "" : (cents / 100).toFixed(2));

export const csvLimits = { characters: 2_000_000, rows: 5000 } as const;

function separatorOf(text: string) {
  let quoted = false;
  const seen: Record<string, number> = { ",": 0, ";": 0, "\t": 0 };
  for (const char of text) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && (char === "\n" || char === "\r")) break;
    else if (!quoted && char in seen) seen[char] += 1;
  }
  return Object.entries(seen).sort((a, b) => b[1] - a[1])[0][1] > 0
    ? Object.entries(seen).sort((a, b) => b[1] - a[1])[0][0]
    : ",";
}

/** Reads a CSV with quotes, line breaks inside quotes, and comma, semicolon, or tab columns. Blank lines are skipped. */
export function parseCsv(input: string): { header: string[]; rows: string[][] } {
  const text = input.replace(/^\uFEFF/, "");
  if (!text.trim()) throw new AppError("That file is empty.", 400);
  if (text.length > csvLimits.characters) throw new AppError("That file is too big. Split it into files under 2 MB.", 413);
  if (text.includes("\u0000")) throw new AppError("That is not a CSV file. Save the spreadsheet as CSV first.", 400);
  const separator = separatorOf(text);
  const table: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  const endCell = () => {
    const clean = value.trim();
    // Undo the guard this app adds on export, so a file can go out and come back unchanged.
    row.push(/^'[=+\-@]/.test(clean) ? clean.slice(1) : clean);
    value = "";
  };
  const endRow = () => {
    endCell();
    if (row.some(Boolean)) table.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { value += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"' && !value.trim()) { quoted = true; value = ""; }
    else if (char === separator) endCell();
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      endRow();
    } else value += char;
  }
  if (quoted) throw new AppError("A quote mark in that file is never closed. Save it as CSV again.", 400);
  if (value || row.length) endRow();
  const [header, ...rows] = table;
  if (!header) throw new AppError("That file is empty.", 400);
  if (!rows.length) throw new AppError("That file has column names but no rows.", 400);
  if (rows.length > csvLimits.rows) throw new AppError(`That file has more than ${csvLimits.rows.toLocaleString("en-US")} rows. Split it up.`, 413);
  return { header, rows };
}
