import { describe, expect, it } from "vitest";
import {
  countBookings,
  filterBookings,
  formatPercent,
  income,
  kpis,
  occupancy,
  parseFilter,
  reportProperties,
} from "@/lib/reports";
import type { Booking, Property } from "@/lib/types";

type B = Pick<Booking, "property_id" | "check_in" | "check_out" | "source" | "status">;
const b = (
  property_id: string,
  check_in: string,
  check_out: string,
  source: B["source"] = "manual",
  status: B["status"] = "confirmada",
): B => ({
  property_id,
  check_in,
  check_out,
  source,
  status,
});

describe("reportes: cantidad de reservas", () => {
  const bookings = [
    b("A", "2027-01-10", "2027-01-14", "manual"),
    b("A", "2027-01-20", "2027-02-03", "airbnb"),
    b("B", "2027-01-05", "2027-01-07", "booking"),
    b("B", "2027-02-01", "2027-02-05", "airbnb", "cancelada"),
    b("B", "2026-12-28", "2027-01-03", "manual"), // llegó el año anterior
  ];
  const { rows, totals } = countBookings(bookings, 2027);

  it("cuenta por mes de llegada, propiedad y plataforma", () => {
    expect(rows[0].total).toBe(3);
    expect(rows[0].byProperty).toEqual({ A: 2, B: 1 });
    expect(rows[0].bySource).toEqual({
      manual: 1,
      airbnb: 1,
      booking: 1,
      otro: 0,
    });
    expect(rows[1].total).toBe(0);
  });

  it("no cuenta canceladas ni reservas que llegaron otro año", () => {
    expect(totals.total).toBe(3);
    expect(rows).toHaveLength(12);
  });
});

describe("reportes: ocupación", () => {
  it("reparte las noches entre meses y cruza de año", () => {
    const occ = occupancy(
      [b("A", "2027-01-30", "2027-02-02"), b("A", "2026-12-30", "2027-01-02"), b("A", "2027-12-31", "2028-01-05")],
      ["A"],
      2027,
    );
    const a = occ.get("A")!;
    expect(a.get("2027-01")).toEqual({ nights: 3, available: 31 }); // 1, 30, 31
    expect(a.get("2027-02")).toEqual({ nights: 1, available: 28 });
    expect(a.get("2027-12")).toEqual({ nights: 1, available: 31 });
    expect(a.get("2027")).toEqual({ nights: 5, available: 365 });
  });

  it("no cuenta dos veces noches en conflicto ni canceladas", () => {
    const occ = occupancy(
      [
        b("A", "2027-03-01", "2027-03-05"),
        b("A", "2027-03-03", "2027-03-06", "airbnb", "conflicto"),
        b("A", "2027-03-10", "2027-03-20", "manual", "cancelada"),
      ],
      ["A", "B"],
      2027,
    );
    expect(occ.get("A")!.get("2027-03")!.nights).toBe(5);
    expect(occ.get("B")!.get("2027-03")!.nights).toBe(0);
  });

  it("formatea porcentajes", () => {
    expect(formatPercent({ nights: 15, available: 30 })).toBe("50%");
    expect(formatPercent({ nights: 0, available: 0 })).toBe("–");
  });

  it("muestra inactivas solo si tienen reservas", () => {
    const p = (id: string, active: boolean) => ({ id, active }) as Property;
    const props = reportProperties([p("A", true), p("B", false), p("C", false)], [b("B", "2027-01-01", "2027-01-02")]);
    expect(props.map((x) => x.id)).toEqual(["A", "B"]);
  });
});

describe("kpis", () => {
  const b = (
    property_id: string,
    check_in: string,
    check_out: string,
    status: "confirmada" | "cancelada" = "confirmada",
  ) => ({
    property_id,
    check_in,
    check_out,
    source: "manual" as const,
    status,
  });

  it("compara el mes con el anterior y cuenta llegadas de 7 días", () => {
    const list = [
      b("a", "2027-02-27", "2027-03-02"), // feb: 2 noches; mar: 1 noche
      b("a", "2027-03-10", "2027-03-20"), // mar: 10 noches
      b("b", "2027-03-15", "2027-03-16", "cancelada"),
      b("a", "2027-03-18", "2027-03-19"),
    ];
    const k = kpis(list, ["a", "b"], "2027-03", "2027-03-12");
    expect(k.bookings).toEqual({ current: 2, previous: 1 });
    // a: 11/31 en marzo (1 noche de la que viene de febrero + 10; la del 18 se pisa). b: 0.
    expect(k.occupancy.current).toBeCloseTo(11 / 31 / 2);
    expect(k.occupancy.previous).toBeCloseTo(2 / 28 / 2);
    expect(k.arrivals).toEqual({ next7: 1, last7: 1 });
  });
});

describe("reportes: filtro por plataforma e ingresos", () => {
  type IB = B & Pick<Booking, "currency" | "total_price" | "deposit">;
  const m = (
    check_in: string,
    total_price: number | null,
    currency: IB["currency"] = "ARS",
    deposit = 0,
    source: B["source"] = "manual",
    status: B["status"] = "confirmada",
  ): IB => ({
    ...b("A", check_in, "2027-12-31", source, status),
    total_price,
    currency,
    deposit,
  });

  it("filtra por plataforma", () => {
    const list = [
      m("2027-01-01", 1, "ARS", 0, "manual"),
      m("2027-01-01", 1, "ARS", 0, "airbnb"),
      m("2027-01-01", 1, "ARS", 0, "booking"),
    ];
    expect(filterBookings(list, "todas")).toHaveLength(3);
    expect(filterBookings(list, "privado").map((x) => x.source)).toEqual(["manual"]);
    expect(filterBookings(list, "airbnb").map((x) => x.source)).toEqual(["airbnb"]);
    expect(parseFilter("booking")).toBe("booking");
    expect(parseFilter("cualquiera")).toBe("todas");
    expect(parseFilter(undefined)).toBe("todas");
  });

  it("suma pesos y dólares por separado, solo privadas, sin canceladas", () => {
    const { rows, totals } = income(
      [
        m("2027-01-10", 100000, "ARS", 30000),
        m("2027-01-20", 50000.5, "ARS"),
        m("2027-01-25", 400, "USD", 100),
        m("2027-02-01", null),
        m("2027-02-03", 999, "ARS", 0, "airbnb"),
        m("2027-02-05", 777, "ARS", 0, "manual", "cancelada"),
        m("2026-12-30", 5000, "ARS"),
      ],
      2027,
    );
    expect(rows[0].ARS).toEqual({
      total: 150000.5,
      deposit: 30000,
      pending: 120000.5,
      count: 2,
    });
    expect(rows[0].USD).toEqual({
      total: 400,
      deposit: 100,
      pending: 300,
      count: 1,
    });
    expect(rows[1].ARS.total).toBe(0);
    expect(rows[1].noPrice).toBe(1);
    expect(totals.ARS.total).toBe(150000.5);
    expect(totals.USD.count).toBe(1);
    expect(totals.noPrice).toBe(1);
  });
});
