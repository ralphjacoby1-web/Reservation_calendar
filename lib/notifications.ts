// Avisos "importantes": reservas que Airbnb o Booking todavía no leyeron de nuestro calendario.
//
// Airbnb y Booking leen nuestro link de exportación cuando quieren (cada 1 a 3 horas,
// a veces más). Hasta que lo leen, una reserva nueva NO está bloqueada allá y alguien
// podría reservar esas fechas. La app anota cada lectura (tabla ical_export_fetches) y
// compara con cuándo cambió cada reserva (bookings.export_changed_at).

import type { BookingSource } from "@/lib/types";

export type ExportPlatform = "airbnb" | "booking";
export const EXPORT_PLATFORMS: ExportPlatform[] = ["airbnb", "booking"];

export type PendingInput = {
  bookings: {
    id: string;
    property_id: string;
    guest_name: string;
    check_in: string;
    check_out: string;
    source: BookingSource;
    export_changed_at: string;
  }[];
  /** Última lectura de cada plataforma por propiedad. */
  fetches: { property_id: string; platform: ExportPlatform; last_fetched_at: string }[];
  /** Links de importación cargados: indican que la propiedad usa esa plataforma. */
  sources: { property_id: string; platform: string }[];
  properties: { id: string; name: string }[];
};

export type PendingBooking = {
  kind: "reserva";
  bookingId: string;
  propertyId: string;
  propertyName: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
  source: BookingSource;
  /** Plataformas que todavía no tienen bloqueada esta reserva. */
  platforms: ExportPlatform[];
  since: string;
};

export type NeverRead = {
  kind: "sin-leer";
  propertyId: string;
  propertyName: string;
  platform: ExportPlatform;
};

export type Notification = PendingBooking | NeverRead;

/**
 * Una plataforma "se usa" en una propiedad si tiene link de importación cargado o si
 * alguna vez leyó nuestro link. Si no se usa, no se avisa nada para esa plataforma.
 * Si se usa pero nunca leyó nuestro link, se avisa una sola vez por propiedad (falta pegar
 * el link en la plataforma) en vez de una vez por reserva.
 */
export function computeNotifications(input: PendingInput): Notification[] {
  const names = new Map(input.properties.map((p) => [p.id, p.name]));
  const key = (propertyId: string, platform: string) => `${propertyId}:${platform}`;
  const lastFetch = new Map(input.fetches.map((f) => [key(f.property_id, f.platform), Date.parse(f.last_fetched_at)]));
  const hasSource = new Set(input.sources.map((s) => key(s.property_id, s.platform)));

  const out: Notification[] = [];
  for (const p of input.properties) {
    for (const platform of EXPORT_PLATFORMS) {
      const k = key(p.id, platform);
      if (hasSource.has(k) && !lastFetch.has(k)) {
        out.push({ kind: "sin-leer", propertyId: p.id, propertyName: p.name, platform });
      }
    }
  }

  for (const b of input.bookings) {
    if (!names.has(b.property_id)) continue;
    const changed = Date.parse(b.export_changed_at);
    const platforms = EXPORT_PLATFORMS.filter((platform) => {
      if (b.source === platform) return false; // ya la tiene: viene de ahí
      const fetched = lastFetch.get(key(b.property_id, platform));
      return fetched !== undefined && fetched < changed;
    });
    if (platforms.length === 0) continue;
    out.push({
      kind: "reserva",
      bookingId: b.id,
      propertyId: b.property_id,
      propertyName: names.get(b.property_id)!,
      guestName: b.guest_name,
      checkIn: b.check_in,
      checkOut: b.check_out,
      source: b.source,
      platforms,
      since: b.export_changed_at,
    });
  }

  // Las reservas más próximas primero (son las más urgentes).
  return out.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "reserva" ? -1 : 1;
    if (a.kind === "reserva" && b.kind === "reserva") return a.checkIn.localeCompare(b.checkIn);
    return 0;
  });
}

const PLATFORM_NAMES: Record<ExportPlatform, string> = { airbnb: "Airbnb", booking: "Booking" };

/** "Airbnb", "Booking" o "Airbnb ni Booking" (para "todavía no está en …"). */
export function platformsText(platforms: ExportPlatform[], joiner = "ni"): string {
  return platforms.map((p) => PLATFORM_NAMES[p]).join(` ${joiner} `);
}

export function platformName(p: ExportPlatform): string {
  return PLATFORM_NAMES[p];
}

/**
 * ¿La pide la plataforma o una persona desde el navegador? Los navegadores mandan
 * "sec-fetch-mode: navigate" al abrir un link; los servidores de Airbnb y Booking no.
 * Así, abrir el link para probarlo no borra los avisos.
 */
export function isBrowserVisit(headers: Headers): boolean {
  return headers.get("sec-fetch-mode") === "navigate" || headers.get("sec-fetch-dest") === "document";
}
