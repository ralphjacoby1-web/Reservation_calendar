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
    perMonth.set(String(year), {
      nights: yearNights,
      available: yearAvailable,
    });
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
    arrivals: {
      next7: arrivalsBetween(today, addDays(today, 7)),
      last7: arrivalsBetween(addDays(today, -7), today),
    },
  };
}

// ---------------------------------------------------------------------------
// Filtro por plataforma e ingresos de las reservas privadas (manuales).

/** Filtro de arriba de Reportes. "privado" = reservas cargadas a mano. */
export const REPORT_FILTERS = ["todas", "airbnb", "booking", "privado"] as const;
export type ReportFilter = (typeof REPORT_FILTERS)[number];

export const FILTER_LABELS: Record<ReportFilter, string> = {
  todas: "Todas",
  airbnb: "Airbnb",
  booking: "Booking",
  privado: "Privado",
};

/** Nombre de cada plataforma en Reportes (las manuales se llaman "Privado"). */
export const REPORT_SOURCE_LABELS: Record<BookingSource, string> = {
  manual: "Privado",
  airbnb: "Airbnb",
  booking: "Booking",
  otro: "Otro",
};

/** Lee el filtro de la URL; cualquier otro valor es "todas". */
export function parseFilter(value: string | undefined): ReportFilter {
  return (REPORT_FILTERS as readonly string[]).includes(value ?? "") ? (value as ReportFilter) : "todas";
}

/** Se queda con las reservas de la plataforma elegida. */
export function filterBookings<T extends Pick<Booking, "source">>(bookings: T[], filter: ReportFilter): T[] {
  if (filter === "todas") return bookings;
  const source: BookingSource = filter === "privado" ? "manual" : filter;
  return bookings.filter((b) => b.source === source);
}

type IncomeBooking = ReportBooking & Pick<Booking, "currency" | "total_price" | "deposit">;

export type Money = {
  /** Suma de los precios. */
  total: number;
  /** Suma de las señas. */
  deposit: number;
  /** Precio − seña. */
  pending: number;
  /** Reservas con precio en esta moneda. */
  count: number;
};

export type IncomeRow = {
  month: string;
  ARS: Money;
  USD: Money;
  /** Reservas privadas sin precio cargado. */
  noPrice: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Ingresos de las reservas privadas por mes de llegada (check-in). Pesos y
 * dólares van por separado, sin convertir. Airbnb y Booking no mandan precios,
 * así que no entran. Las canceladas no cuentan.
 */
export function income(bookings: IncomeBooking[], year: number): { rows: IncomeRow[]; totals: IncomeRow } {
  const money = (): Money => ({ total: 0, deposit: 0, pending: 0, count: 0 });
  const empty = (month: string): IncomeRow => ({
    month,
    ARS: money(),
    USD: money(),
    noPrice: 0,
  });
  const rows = monthsOfYear(year).map(empty);
  const totals = empty(String(year));
  const index = new Map(rows.map((r, i) => [r.month, i]));

  for (const b of bookings) {
    if (b.source !== "manual" || b.status === "cancelada") continue;
    const i = index.get(monthOf(b.check_in));
    if (i === undefined) continue;
    for (const r of [rows[i], totals]) {
      if (b.total_price == null) {
        r.noPrice++;
        continue;
      }
      const m = r[b.currency === "USD" ? "USD" : "ARS"];
      const deposit = b.deposit ?? 0;
      m.total = round2(m.total + b.total_price);
      m.deposit = round2(m.deposit + deposit);
      m.pending = round2(m.pending + b.total_price - deposit);
      m.count++;
    }
  }
  return { rows, totals };
}
