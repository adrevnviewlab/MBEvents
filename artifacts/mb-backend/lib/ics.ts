// Calendar files that Google, Apple, and Outlook can read (RFC 5545).

export type IcsEvent = {
  uid: string;
  /** Day only, or an exact start and end in ISO time. */
  day: string;
  startsAt: string | null;
  endsAt: string | null;
  title: string;
  location: string;
  notes: string;
  tentative: boolean;
  updatedAt: string;
};

const escape = (text: string) => text.replace(/\\/g, "\\\\").replace(/[;,]/g, (char) => `\\${char}`).replace(/\r\n|\r|\n/g, "\\n");
const utc = (value: string) => `${new Date(value).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
const dayText = (day: string) => day.replace(/-/g, "");
const dayAfter = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);

// A line is at most 75 bytes; the rest continues on lines that start with a space.
function fold(line: string) {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      lines.push(current);
      current = " ";
      bytes = 1;
    }
    current += char;
    bytes += size;
  }
  return [...lines, current].join("\r\n");
}

export function icsCalendar(name: string, events: IcsEvent[]) {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MB Events//Office//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${escape(name)}`, "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
  ];
  for (const event of events) {
    lines.push("BEGIN:VEVENT", `UID:${event.uid}`, `DTSTAMP:${utc(event.updatedAt)}`, `LAST-MODIFIED:${utc(event.updatedAt)}`);
    if (event.startsAt && event.endsAt) lines.push(`DTSTART:${utc(event.startsAt)}`, `DTEND:${utc(event.endsAt)}`);
    else lines.push(`DTSTART;VALUE=DATE:${dayText(event.day)}`, `DTEND;VALUE=DATE:${dayText(dayAfter(event.day))}`);
    lines.push(`SUMMARY:${escape(event.title)}`);
    if (event.location) lines.push(`LOCATION:${escape(event.location)}`);
    if (event.notes) lines.push(`DESCRIPTION:${escape(event.notes)}`);
    lines.push(`STATUS:${event.tentative ? "TENTATIVE" : "CONFIRMED"}`, "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(fold).join("\r\n")}\r\n`;
}
