// Armado del .ics que la app le ofrece a Airbnb y Booking.

import type { BookingSource } from "@/lib/types";

export type ExportBooking = {
  id: string;
  check_in: string;
  check_out: string;
  source: BookingSource;
};

function icalDate(iso: string): string {
  return iso.replaceAll("-", "");
}

function stamp(now: Date): string {
  return now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Corta líneas largas a 75 caracteres como pide el formato. */
function fold(line: string): string {
  if (line.length <= 75) return line;
  const parts = [line.slice(0, 75)];
  for (let i = 75; i < line.length; i += 74) parts.push(" " + line.slice(i, i + 74));
  return parts.join("\r\n");
}

/**
 * Calendario con las fechas ocupadas. No incluye nombres ni datos del huésped:
 * el link es público, así que solo dice "Reservado".
 */
export function buildIcs(propertyName: string, bookings: ExportBooking[], now: Date = new Date()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Reservation calendar//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(propertyName)}`,
  ];
  for (const b of bookings) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${b.id}@reservation-calendar`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${icalDate(b.check_in)}`,
      `DTEND;VALUE=DATE:${icalDate(b.check_out)}`,
      "SUMMARY:Reservado",
      "TRANSP:OPAQUE",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

export const EXPORT_TARGETS = ["airbnb", "booking", "todo"] as const;
export type ExportTarget = (typeof EXPORT_TARGETS)[number];

/**
 * Qué reservas van en el calendario para cada plataforma: todas menos las que
 * vienen de esa misma plataforma (ella ya las tiene; mandarlas de vuelta sería un eco).
 * Así Airbnb se entera de las de Booking y de las manuales, y al revés.
 */
export function bookingsForTarget<T extends ExportBooking>(target: ExportTarget, bookings: T[]): T[] {
  if (target === "todo") return bookings;
  return bookings.filter((b) => b.source !== target);
}
