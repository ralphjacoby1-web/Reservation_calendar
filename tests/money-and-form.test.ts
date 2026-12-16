import { describe, expect, it } from "vitest";
import { parseBookingForm } from "@/lib/booking-form";
import { balance, formatMoney, parseMoney } from "@/lib/money";

describe("montos", () => {
  it("entiende montos escritos a la argentina", () => {
    expect(parseMoney("150.000")).toBe(150000);
    expect(parseMoney("1.500,50")).toBe(1500.5);
    expect(parseMoney("1500.5")).toBe(1500.5);
    expect(parseMoney("$ 20.000")).toBe(20000);
    expect(parseMoney("")).toBeNull();
    expect(parseMoney("abc")).toBeNaN();
  });

  it("calcula saldo y formatea", () => {
    expect(balance(150000, 50000)).toBe(100000);
    expect(balance(null, 10)).toBeNull();
    expect(formatMoney(150000, "ARS")).toBe("$ 150.000");
    expect(formatMoney(200, "USD")).toBe("US$ 200");
  });
});

const PROP = "3f0c6f1e-8a4e-4b8e-9a43-2b7d1c1f0a11";

function form(over: Record<string, string> = {}) {
  const fd = new FormData();
  const base: Record<string, string> = {
    property_id: PROP, check_in: "2027-01-10", check_out: "2027-01-14", guest_name: "María",
    guest_phone: "", guests_count: "2", origin: "whatsapp", currency: "USD",
    total_price: "400", deposit: "100", notes: "",
  };
  for (const [k, v] of Object.entries({ ...base, ...over })) fd.set(k, v);
  return fd;
}

describe("formulario de reserva", () => {
  it("acepta una reserva válida", () => {
    const r = parseBookingForm(form());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data).toMatchObject({ guests_count: 2, total_price: 400, deposit: 100, guest_phone: null, notes: null });
    }
  });

  it("rechaza salida antes de la llegada", () => {
    const r = parseBookingForm(form({ check_out: "2027-01-10" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toContain("La salida tiene que ser después de la llegada");
  });

  it("rechaza seña mayor al precio y datos faltantes", () => {
    const r = parseBookingForm(form({ deposit: "500", guest_name: " " }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors).toContain("La seña no puede ser mayor al precio");
      expect(r.errors).toContain("Falta el nombre del huésped");
    }
  });

  it("permite reserva sin precio (seña 0)", () => {
    const r = parseBookingForm(form({ total_price: "", deposit: "" }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toMatchObject({ total_price: null, deposit: 0 });
  });
});
