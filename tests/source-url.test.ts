import { describe, expect, it } from "vitest";
import { isAllowedSourceUrl, normalizeSourceUrl } from "@/lib/ical/source-url";

describe("links iCal permitidos", () => {
  it("acepta los links reales de Airbnb y Booking", () => {
    expect(isAllowedSourceUrl("airbnb", "https://www.airbnb.com/calendar/ical/123.ics?s=abc")).toBe(true);
    expect(isAllowedSourceUrl("airbnb", "https://www.airbnb.com.ar/calendar/ical/123.ics?s=abc")).toBe(true);
    expect(isAllowedSourceUrl("airbnb", "https://es.airbnb.com/calendar/ical/1.ics")).toBe(true);
    expect(isAllowedSourceUrl("booking", "https://ical.booking.com/v1/export?t=abc")).toBe(true);
    expect(isAllowedSourceUrl("booking", "https://admin.booking.com/hotel/ical.html?t=x")).toBe(true);
  });

  it("rechaza otros sitios aunque nombren a la plataforma", () => {
    expect(isAllowedSourceUrl("airbnb", "https://evil.example/?airbnb.com")).toBe(false);
    expect(isAllowedSourceUrl("airbnb", "https://airbnb.com.evil.example/x.ics")).toBe(false);
    expect(isAllowedSourceUrl("booking", "https://booking.com.evil.example/x")).toBe(false);
    expect(isAllowedSourceUrl("booking", "https://notbooking.com/x")).toBe(false);
    expect(isAllowedSourceUrl("airbnb", "http://169.254.169.254/latest/meta-data/?airbnb.")).toBe(false);
    expect(isAllowedSourceUrl("airbnb", "https://user:pw@www.airbnb.com/x")).toBe(false);
    expect(isAllowedSourceUrl("booking", "https://ical.booking.com:8443/x")).toBe(false);
    expect(isAllowedSourceUrl("airbnb", "https://ical.booking.com/x")).toBe(false);
    expect(isAllowedSourceUrl("otro", "https://www.airbnb.com/x")).toBe(false);
  });

  it("convierte webcal:// y rechaza lo que no es https", () => {
    expect(normalizeSourceUrl(" webcal://www.airbnb.com/calendar/ical/1.ics ")).toBe("https://www.airbnb.com/calendar/ical/1.ics");
    expect(normalizeSourceUrl("http://www.airbnb.com/x")).toBeNull();
    expect(normalizeSourceUrl("file:///etc/passwd")).toBeNull();
    expect(normalizeSourceUrl("no es un link")).toBeNull();
  });
});
