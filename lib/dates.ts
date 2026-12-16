// Fechas de reservas como texto "aaaa-mm-dd" (sin hora ni zona horaria),
// igual que las guarda Postgres en columnas `date`. Así no hay corrimientos
// de un día por la zona horaria.

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export function isIsoDate(s: string): boolean {
  if (!ISO_RE.test(s)) return false;
  return toIso(fromIso(s)) === s;
}

/** "2027-01-10" → Date a las 00:00 UTC de ese día. */
export function fromIso(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  return toIso(new Date(fromIso(iso).getTime() + days * DAY_MS));
}

/** Noches entre llegada y salida (la salida no cuenta). */
export function nights(checkIn: string, checkOut: string): number {
  return Math.round((fromIso(checkOut).getTime() - fromIso(checkIn).getTime()) / DAY_MS);
}

/** ¿Se pisan dos estadías? Salir el mismo día que otro entra NO es superposición. */
export function overlaps(aIn: string, aOut: string, bIn: string, bOut: string): boolean {
  return aIn < bOut && bIn < aOut;
}

/** "2027-01" del mes que contiene la fecha. */
export function monthOf(iso: string): string {
  return iso.slice(0, 7);
}

export function isMonth(s: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

export function monthStart(month: string): string {
  return `${month}-01`;
}

/** Primer día del mes siguiente (fin exclusivo). */
export function monthEnd(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return toIso(new Date(Date.UTC(y, m, 1)));
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  return toIso(new Date(Date.UTC(y, m - 1 + delta, 1))).slice(0, 7);
}

/** Todos los días del mes, en orden. */
export function daysOfMonth(month: string): string[] {
  const out: string[] = [];
  for (let d = monthStart(month); d < monthEnd(month); d = addDays(d, 1)) out.push(d);
  return out;
}

/** 0 = lunes … 6 = domingo. */
export function weekdayMon0(iso: string): number {
  return (fromIso(iso).getUTCDay() + 6) % 7;
}

/**
 * Semanas (lunes a domingo) que cubren el mes, para la vista mensual.
 * Incluye días del mes anterior/siguiente para completar las semanas.
 */
export function weeksOfMonth(month: string): string[][] {
  const first = monthStart(month);
  let day = addDays(first, -weekdayMon0(first));
  const end = monthEnd(month);
  const weeks: string[][] = [];
  while (day < end) {
    const week: string[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(day);
      day = addDays(day, 1);
    }
    weeks.push(week);
  }
  return weeks;
}

/** Hoy en Argentina, como "aaaa-mm-dd". */
export function todayAR(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** "2027-01-10" → "10/01/2027". */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** "2027-01-10" → "10/01". */
export function formatShort(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
export const WEEKDAYS_SHORT = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];

/** "2027-01" → "Enero 2027". */
export function formatMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  const name = MONTHS[m - 1];
  return `${name[0].toUpperCase()}${name.slice(1)} ${y}`;
}

/**
 * Para la grilla: columnas (0 = primer día del mes) que ocupa una reserva
 * dentro del mes, o null si no cae en el mes. `end` es exclusivo.
 */
export function spanInMonth(
  checkIn: string,
  checkOut: string,
  month: string,
): { start: number; end: number; startsBefore: boolean; endsAfter: boolean } | null {
  const ms = monthStart(month);
  const me = monthEnd(month);
  if (!overlaps(checkIn, checkOut, ms, me)) return null;
  const from = checkIn < ms ? ms : checkIn;
  const to = checkOut > me ? me : checkOut;
  return {
    start: nights(ms, from),
    end: nights(ms, to),
    startsBefore: checkIn < ms,
    endsAfter: checkOut > me,
  };
}
