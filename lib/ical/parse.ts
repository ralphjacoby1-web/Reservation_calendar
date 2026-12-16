// Lectura de archivos .ics (iCalendar) como los que exportan Airbnb y Booking.
// Es un lector chico a propósito: esas plataformas mandan solo eventos de día
// completo con UID, DTSTART, DTEND, SUMMARY y a veces DESCRIPTION.

import { addDays, isIsoDate, todayAR } from "@/lib/dates";
import type { BookingSource } from "@/lib/types";

export type RawEvent = {
  uid: string;
  start: string; // aaaa-mm-dd
  end: string; // aaaa-mm-dd (exclusivo: día de salida)
  summary: string;
  description: string;
  cancelled: boolean;
};

export type ImportEvent = {
  uid: string;
  check_in: string;
  check_out: string;
  name: string;
  summary: string;
  is_block: boolean;
};

function unescapeText(s: string): string {
  return s.replace(/\\([\\;,nN])/g, (_, c: string) => (c === "n" || c === "N" ? "\n" : c));
}

/** "20270110", "20270110T140000Z", "20270110T140000" → "2027-01-10". */
export function parseIcalDate(value: string): string | null {
  const v = value.trim();
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(v);
  if (!m) return null;
  const [, y, mo, d, hh, mi, ss, z] = m;
  if (hh && z) {
    // Hora UTC: se pasa al día de Argentina.
    return todayAR(new Date(Date.UTC(+y, +mo - 1, +d, +hh, +mi, +ss)));
  }
  const iso = `${y}-${mo}-${d}`;
  return isIsoDate(iso) ? iso : null;
}

/** Devuelve los eventos del archivo. Lanza error si no parece un .ics. */
export function parseIcs(text: string): RawEvent[] {
  if (!/BEGIN:VCALENDAR/i.test(text)) {
    throw new Error("El link no devolvió un calendario iCal (.ics). Revisá que sea el link de exportación.");
  }
  // Las líneas largas vienen partidas: la continuación empieza con espacio o tab.
  const lines = text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  const events: RawEvent[] = [];
  let cur: Record<string, string> | null = null;

  for (const line of lines) {
    const upper = line.toUpperCase();
    if (upper === "BEGIN:VEVENT") {
      cur = {};
      continue;
    }
    if (upper === "END:VEVENT") {
      if (cur) {
        const start = cur.DTSTART ? parseIcalDate(cur.DTSTART) : null;
        let end = cur.DTEND ? parseIcalDate(cur.DTEND) : null;
        if (start && (!end || end <= start)) end = addDays(start, 1);
        if (start && end && cur.UID) {
          events.push({
            uid: cur.UID.trim(),
            start,
            end,
            summary: unescapeText(cur.SUMMARY ?? "").trim(),
            description: unescapeText(cur.DESCRIPTION ?? "").trim(),
            cancelled: (cur.STATUS ?? "").trim().toUpperCase() === "CANCELLED",
          });
        }
      }
      cur = null;
      continue;
    }
    if (!cur) continue;
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const name = line.slice(0, colon).split(";")[0].toUpperCase();
    if (!(name in cur)) cur[name] = line.slice(colon + 1);
  }
  return events;
}

const BLOCK_RE = /not available|no disponible|blocked|bloquead/i;

/** Nombre corto para mostrar en el calendario y si es solo un bloqueo de fechas. */
export function describeEvent(platform: BookingSource, ev: RawEvent): { name: string; is_block: boolean } {
  if (platform === "airbnb") {
    const code = /reservations\/details\/([A-Z0-9]+)/i.exec(ev.description)?.[1];
    // Airbnb manda "Reserved" para reservas y "Airbnb (Not available)" para días bloqueados.
    if (!code && BLOCK_RE.test(ev.summary)) return { name: "Airbnb (bloqueado)", is_block: true };
    return { name: code ? `Airbnb ${code}` : "Airbnb", is_block: false };
  }
  if (platform === "booking") {
    // Booking manda "CLOSED - Not available" tanto para reservas como para bloqueos:
    // no se pueden distinguir, así que se toman todas como reservas.
    return { name: "Booking", is_block: false };
  }
  return { name: ev.summary || "Otro", is_block: false };
}

/** Eventos listos para guardar: sin cancelados y solo los que no terminaron hace mucho. */
export function toImportEvents(platform: BookingSource, events: RawEvent[]): ImportEvent[] {
  const seen = new Set<string>();
  const out: ImportEvent[] = [];
  for (const ev of events) {
    if (ev.cancelled || seen.has(ev.uid)) continue;
    seen.add(ev.uid);
    const { name, is_block } = describeEvent(platform, ev);
    out.push({ uid: ev.uid, check_in: ev.start, check_out: ev.end, name, summary: ev.summary, is_block });
  }
  return out;
}
