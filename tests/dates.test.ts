import { describe, expect, it } from "vitest";
import {
  addDays, daysOfMonth, formatDate, formatMonth, isIsoDate, monthEnd, nights, overlaps,
  shiftMonth, spanInMonth, todayAR, weeksOfMonth,
} from "@/lib/dates";

describe("fechas", () => {
  it("valida fechas ISO reales", () => {
    expect(isIsoDate("2027-02-28")).toBe(true);
    expect(isIsoDate("2027-02-30")).toBe(false);
    expect(isIsoDate("10/01/2027")).toBe(false);
  });

  it("cuenta noches sin contar el día de salida", () => {
    expect(nights("2027-01-10", "2027-01-14")).toBe(4);
    expect(nights("2027-03-31", "2027-04-02")).toBe(2);
  });

  it("salir el mismo día que otro entra no es superposición", () => {
    expect(overlaps("2027-01-10", "2027-01-14", "2027-01-14", "2027-01-16")).toBe(false);
    expect(overlaps("2027-01-10", "2027-01-14", "2027-01-13", "2027-01-16")).toBe(true);
    expect(overlaps("2027-01-10", "2027-01-20", "2027-01-12", "2027-01-13")).toBe(true);
  });

  it("maneja meses y años", () => {
    expect(monthEnd("2027-12")).toBe("2028-01-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(daysOfMonth("2028-02")).toHaveLength(29);
    expect(addDays("2027-12-31", 1)).toBe("2028-01-01");
  });

  it("arma semanas de lunes a domingo", () => {
    const weeks = weeksOfMonth("2027-02"); // 1/2/2027 es lunes
    expect(weeks[0][0]).toBe("2027-02-01");
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks.at(-1)!.at(-1)).toBe("2027-02-28");
  });

  it("recorta reservas al mes en la grilla", () => {
    expect(spanInMonth("2027-01-30", "2027-02-03", "2027-01")).toEqual({
      start: 29, end: 31, startsBefore: false, endsAfter: true,
    });
    expect(spanInMonth("2027-01-30", "2027-02-03", "2027-02")).toEqual({
      start: 0, end: 2, startsBefore: true, endsAfter: false,
    });
    expect(spanInMonth("2027-03-01", "2027-03-03", "2027-02")).toBeNull();
  });

  it("formatea en castellano", () => {
    expect(formatDate("2027-01-05")).toBe("05/01/2027");
    expect(formatMonth("2027-09")).toBe("Septiembre 2027");
  });

  it("usa la hora de Argentina para 'hoy'", () => {
    // 01:00 UTC del 1/1 es todavía 31/12 en Argentina (UTC-3).
    expect(todayAR(new Date("2027-01-01T01:00:00Z"))).toBe("2026-12-31");
  });
});
