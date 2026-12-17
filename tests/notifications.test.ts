import { describe, expect, it } from "vitest";
import { computeNotifications, isBrowserVisit, platformsText, type PendingInput } from "@/lib/notifications";

const base = (over: Partial<PendingInput> = {}): PendingInput => ({
  properties: [{ id: "p1", name: "Depto" }],
  sources: [
    { property_id: "p1", platform: "airbnb" },
    { property_id: "p1", platform: "booking" },
  ],
  fetches: [
    { property_id: "p1", platform: "airbnb", last_fetched_at: "2027-01-01T12:00:00Z" },
    { property_id: "p1", platform: "booking", last_fetched_at: "2027-01-01T12:00:00Z" },
  ],
  bookings: [],
  ...over,
});

const booking = (source: "manual" | "airbnb" | "booking", changed: string) => ({
  id: `b-${source}`,
  property_id: "p1",
  guest_name: "Ana",
  check_in: "2027-02-01",
  check_out: "2027-02-04",
  source,
  export_changed_at: changed,
});

describe("computeNotifications", () => {
  it("manual cargada después de la última lectura: pendiente en las dos", () => {
    const n = computeNotifications(base({ bookings: [booking("manual", "2027-01-01T13:00:00Z")] }));
    expect(n).toHaveLength(1);
    expect(n[0]).toMatchObject({ kind: "reserva", platforms: ["airbnb", "booking"] });
  });

  it("se apaga cuando la plataforma la leyó", () => {
    const n = computeNotifications(
      base({
        bookings: [booking("manual", "2027-01-01T11:00:00Z")],
      }),
    );
    expect(n).toEqual([]);
  });

  it("solo una plataforma leyó: queda pendiente la otra", () => {
    const n = computeNotifications(
      base({
        fetches: [
          { property_id: "p1", platform: "airbnb", last_fetched_at: "2027-01-01T14:00:00Z" },
          { property_id: "p1", platform: "booking", last_fetched_at: "2027-01-01T12:00:00Z" },
        ],
        bookings: [booking("manual", "2027-01-01T13:00:00Z")],
      }),
    );
    expect(n[0]).toMatchObject({ platforms: ["booking"] });
  });

  it("una de Airbnb solo queda pendiente en Booking", () => {
    const n = computeNotifications(base({ bookings: [booking("airbnb", "2027-01-01T13:00:00Z")] }));
    expect(n[0]).toMatchObject({ platforms: ["booking"] });
  });

  it("plataforma cargada que nunca leyó: un aviso por propiedad, no por reserva", () => {
    const n = computeNotifications(
      base({
        fetches: [{ property_id: "p1", platform: "airbnb", last_fetched_at: "2027-01-01T12:00:00Z" }],
        bookings: [booking("manual", "2027-01-01T11:00:00Z")],
      }),
    );
    expect(n).toEqual([{ kind: "sin-leer", propertyId: "p1", propertyName: "Depto", platform: "booking" }]);
  });

  it("plataforma que la propiedad no usa: sin avisos", () => {
    const n = computeNotifications(
      base({ sources: [], fetches: [], bookings: [booking("manual", "2027-01-01T13:00:00Z")] }),
    );
    expect(n).toEqual([]);
  });
});

describe("isBrowserVisit", () => {
  it("navegador sí, servidor de la plataforma no", () => {
    expect(isBrowserVisit(new Headers({ "sec-fetch-mode": "navigate" }))).toBe(true);
    expect(isBrowserVisit(new Headers({ "user-agent": "Airbnb" }))).toBe(false);
  });
});

it("platformsText", () => {
  expect(platformsText(["airbnb", "booking"])).toBe("Airbnb ni Booking");
  expect(platformsText(["booking"])).toBe("Booking");
});
