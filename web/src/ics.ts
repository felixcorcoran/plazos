/**
 * The deadline as a calendar file (RFC 5545): an all-day event on the last
 * day, with a reminder at 09:00 the day before, that any calendar app opens.
 */

export interface DeadlineEvent {
  lastDay: string;
  title: string;
  description: string;
  url: string;
  /** Today's date and time, for DTSTAMP and a unique UID. */
  now: Date;
}

function compact(iso: string): string {
  return iso.replaceAll("-", "");
}

function nextDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

/** Text values escape backslashes, semicolons, commas and line breaks. */
export function escapeText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Lines longer than 75 bytes continue on the next line after a space. */
export function fold(line: string): string {
  const bytes = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const length = bytes.encode(char).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (size + length > limit) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += length;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

export function deadlineIcs(event: DeadlineEvent): string {
  const stamp = event.now.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const uid = `${compact(event.lastDay)}-${event.now.getTime().toString(36)}@plazos`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//plazos//plazos-es//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(event.lastDay)}`,
    `DTEND;VALUE=DATE:${compact(nextDay(event.lastDay))}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(event.description)}`,
    `URL:${event.url}`,
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(event.title)}`,
    "TRIGGER:-PT15H", // 09:00 the day before
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
