import { describe, expect, it } from "vitest";
import { bookingsForTarget, buildIcs } from "@/lib/ical/export";
import { parseIcalDate, parseIcs, toImportEvents } from "@/lib/ical/parse";

const AIRBNB = [
  "BEGIN:VCALENDAR",
  "PRODID:-//Airbnb Inc//Hosting Calendar 1.0//EN",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20270114",
  "DTSTART;VALUE=DATE:20270110",
  "UID:1418fb94e984-abc@airbnb.com",
  "DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/det",
  " ails/HMABC123XY\\nPhone Number (Last 4 Digits): 1234",
  "SUMMARY:Reserved",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20270301",
  "DTSTART;VALUE=DATE:20270225",
  "UID:7f2-block@airbnb.com",
  "SUMMARY:Airbnb (Not available)",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

const BOOKING = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//admin.booking.com//EN
BEGIN:VEVENT
UID:abc123@booking.com
DTSTART;VALUE=DATE:20270120
DTEND;VALUE=DATE:20270122
SUMMARY:CLOSED - Not available
END:VEVENT
BEGIN:VEVENT
UID:cancel@booking.com
DTSTART;VALUE=DATE:20270201
DTEND;VALUE=DATE:20270202
STATUS:CANCELLED
END:VEVENT
END:VCALENDAR
`;

describe("parseIcs", () => {
  it("lee un calendario de Airbnb con líneas partidas", () => {
    const events = toImportEvents("airbnb", parseIcs(AIRBNB));
    expect(events).toEqual([
      { uid: "1418fb94e984-abc@airbnb.com", check_in: "2027-01-10", check_out: "2027-01-14", name: "Airbnb HMABC123XY", summary: "Reserved", is_block: false },
      { uid: "7f2-block@airbnb.com", check_in: "2027-02-25", check_out: "2027-03-01", name: "Airbnb (bloqueado)", summary: "Airbnb (Not available)", is_block: true },
    ]);
  });

  it("lee Booking y descarta los cancelados", () => {
    const events = toImportEvents("booking", parseIcs(BOOKING));
    expect(events).toEqual([
      { uid: "abc123@booking.com", check_in: "2027-01-20", check_out: "2027-01-22", name: "Booking", summary: "CLOSED - Not available", is_block: false },
    ]);
  });

  it("si no es un .ics da un error claro", () => {
    expect(() => parseIcs("<html>login</html>")).toThrow(/iCal/);
  });

  it("si falta DTEND usa un día", () => {
    const ev = parseIcs("BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:x\nDTSTART;VALUE=DATE:20270105\nEND:VEVENT\nEND:VCALENDAR");
    expect(ev[0]).toMatchObject({ start: "2027-01-05", end: "2027-01-06" });
  });

  it("fechas con hora UTC pasan al día de Argentina", () => {
    expect(parseIcalDate("20270110T020000Z")).toBe("2027-01-09");
    expect(parseIcalDate("20270110T150000Z")).toBe("2027-01-10");
    expect(parseIcalDate("20270110")).toBe("2027-01-10");
    expect(parseIcalDate("20271340")).toBeNull();
  });
});

describe("buildIcs", () => {
  const bookings = [
    { id: "m1", check_in: "2027-01-10", check_out: "2027-01-14", source: "manual" as const },
    { id: "a1", check_in: "2027-02-01", check_out: "2027-02-03", source: "airbnb" as const },
    { id: "b1", check_in: "2027-03-01", check_out: "2027-03-03", source: "booking" as const },
  ];

  it("arma un .ics válido que el lector propio puede leer", () => {
    const ics = buildIcs("Depto, Centro", bookings, new Date("2027-01-01T00:00:00Z"));
    expect(ics).toContain("X-WR-CALNAME:Depto\\, Centro");
    expect(ics).toContain("DTSTART;VALUE=DATE:20270110");
    expect(ics.split("\r\n").every((l) => l.length <= 75)).toBe(true);
    expect(parseIcs(ics).map((e) => [e.start, e.end])).toEqual([
      ["2027-01-10", "2027-01-14"],
      ["2027-02-01", "2027-02-03"],
      ["2027-03-01", "2027-03-03"],
    ]);
  });

  it("a cada plataforma no le devuelve sus propias reservas", () => {
    expect(bookingsForTarget("airbnb", bookings).map((b) => b.id)).toEqual(["m1", "b1"]);
    expect(bookingsForTarget("booking", bookings).map((b) => b.id)).toEqual(["m1", "a1"]);
  });
});
