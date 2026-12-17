// Qué links iCal se aceptan para importar. El servidor descarga lo que esté
// guardado acá, así que solo se permiten links https de Airbnb o Booking:
// así nadie puede hacer que la app pida direcciones internas u otros sitios.

import type { BookingSource } from "@/lib/types";

const HOSTS: Partial<Record<BookingSource, RegExp>> = {
  // airbnb.com, airbnb.com.ar, es.airbnb.com, www.airbnb.co.uk, ...
  airbnb: /^([a-z0-9-]+\.)*airbnb\.[a-z]{2,3}(\.[a-z]{2})?$/,
  // admin.booking.com, ical.booking.com, ...
  booking: /^([a-z0-9-]+\.)*booking\.com$/,
};

/** Normaliza el link (webcal:// → https://). Devuelve null si no es un link https válido. */
export function normalizeSourceUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim().replace(/^webcal:\/\//i, "https://"));
    if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** true si el link es https y su dominio es el de la plataforma. */
export function isAllowedSourceUrl(platform: BookingSource, url: string): boolean {
  const re = HOSTS[platform];
  if (!re) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.username && !u.password && !u.port && re.test(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}
