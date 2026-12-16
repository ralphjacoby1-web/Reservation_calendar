// Cálculos de la pantalla Reportes. Funciones puras (sin base de datos) para
// poder probarlas con tests.

import { addDays, daysOfMonth, monthOf, shiftMonth } from "@/lib/dates";
import type { Booking, BookingSource, Property } from "@/lib/types";

type ReportBooking = Pick<Booking, "property_id" | "check_in" | "check_out" | "source" | "status">;

/** Plataformas en el orden en que se muestran. */
export const REPORT_SOURCES: BookingSource[] = ["manual", "airbnb", "booking", "otro"];

/** Los 12 meses del año: "2027-01" … "2027-12". */
export function monthsOfYear(year: number): string[] {
  return Array.from({ length: 12 }, (_, i) => shiftMonth(`${year}-01`, i));
}

export type CountRow = {
  month: string;
  total: number;
  byProperty: Record<string, number>;
  bySource: Record<BookingSource, number>;
};

/**
 * Cantidad de reservas por mes. Cada reserva cuenta en el mes en que llega
 * (check-in). Las canceladas no cuentan.
 */
export function countBookings(bookings: ReportBooking[], year: number): { rows: CountRow[]; totals: CountRow } {
  const empty = (month: string): CountRow => ({
    month,
    total: 0,
    byProperty: {},
    bySource: { manual: 0, airbnb: 0, booking: 0, otro: 0 },
  });
  const rows = monthsOfYear(year).map(empty);
  const totals = empty(String(year));
  const index = new Map(rows.map((r, i) => [r.month, i]));

  for (const b of bookings) {
    if (b.status === "cancelada") continue;
    const i = index.get(monthOf(b.check_in));
    if (i === undefined) continue;
    for (const r of [rows[i], totals]) {
      r.total++;
      r.byProperty[b.property_id] = (r.byProperty[b.property_id] ?? 0) + 1;
      r.bySource[b.source]++;
    }
  }
  return { rows, totals };
}

export type Occupancy = { nights: number; available: number };

/**
 * Ocupación por propiedad y mes: noches ocupadas / noches del mes.
 * Una reserva que cruza de un mes a otro suma en cada mes solo sus noches de ese
 * mes. Si dos reservas se pisan (conflicto), la noche cuenta una sola vez.
 */
export function occupancy(
  bookings: ReportBooking[],
  propertyIds: string[],
  year: number,
): Map<string, Map<string, Occupancy>> {
  const months = monthsOfYear(year);
  const nightsByProperty = new Map<string, Set<string>>(propertyIds.map((id) => [id, new Set()]));
  const first = `${year}-01-01`;
  const end = `${year + 1}-01-01`;

  for (const b of bookings) {
    if (b.status === "cancelada") continue;
    const set = nightsByProperty.get(b.property_id);
    if (!set) continue;
    const from = b.check_in > first ? b.check_in : first;
    const to = b.check_out < end ? b.check_out : end;
    for (let d = from; d < to; d = addDays(d, 1)) set.add(d);
  }

  const out = new Map<string, Map<string, Occupancy>>();
  for (const [id, set] of nightsByProperty) {
    const perMonth = new Map<string, Occupancy>();
    let yearNights = 0;
    let yearAvailable = 0;
    for (const m of months) {
      const days = daysOfMonth(m);
      const n = days.filter((d) => set.has(d)).length;
      perMonth.set(m, { nights: n, available: days.length });
      yearNights += n;
      yearAvailable += days.length;
    }
    perMonth.set(String(year), { nights: yearNights, available: yearAvailable });
    out.set(id, perMonth);
  }
  return out;
}

/** 0.4567 → "46%". */
export function formatPercent(o: Occupancy): string {
  if (o.available === 0) return "–";
  return `${Math.round((o.nights / o.available) * 100)}%`;
}

/**
 * Propiedades que se muestran: las activas, más las inactivas que tienen
 * reservas en el año.
 */
export function reportProperties(properties: Property[], bookings: ReportBooking[]): Property[] {
  const withBookings = new Set(bookings.filter((b) => b.status !== "cancelada").map((b) => b.property_id));
  return properties.filter((p) => p.active || withBookings.has(p.id));
}

export type Kpis = {
  month: string;
  bookings: { current: number; previous: number };
  /** Ocupación promedio de las propiedades (0–1). */
  occupancy: { current: number; previous: number };
  arrivals: { next7: number; last7: number };
};

/**
 * Números de las tarjetas de arriba de Reportes: un mes contra el anterior y
 * llegadas de los próximos 7 días contra los 7 anteriores. Las canceladas no cuentan.
 */
export function kpis(bookings: ReportBooking[], propertyIds: string[], month: string, today: string): Kpis {
  const live = bookings.filter((b) => b.status !== "cancelada" && propertyIds.includes(b.property_id));
  const prev = shiftMonth(month, -1);
  const count = (m: string) => live.filter((b) => monthOf(b.check_in) === m).length;
  const occ = (m: string) => {
    if (propertyIds.length === 0) return 0;
    const days = daysOfMonth(m);
    let sum = 0;
    for (const id of propertyIds) {
      const nights = new Set<string>();
      for (const b of live) {
        if (b.property_id !== id) continue;
        for (const d of days) if (b.check_in <= d && d < b.check_out) nights.add(d);
      }
      sum += nights.size / days.length;
    }
    return sum / propertyIds.length;
  };
  const arrivalsBetween = (from: string, to: string) =>
    live.filter((b) => b.check_in >= from && b.check_in < to).length;
  return {
    month,
    bookings: { current: count(month), previous: count(prev) },
    occupancy: { current: occ(month), previous: occ(prev) },
    arrivals: { next7: arrivalsBetween(today, addDays(today, 7)), last7: arrivalsBetween(addDays(today, -7), today) },
  };
}
