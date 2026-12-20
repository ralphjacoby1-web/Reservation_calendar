import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { computeNotifications, type Notification } from "@/lib/notifications";
import type { Booking, Property } from "@/lib/types";

/**
 * Usuario logueado o redirige al login. Usar en páginas y acciones.
 *
 * Usa getClaims() en vez de getUser(): verifica la firma del token de sesión
 * localmente (con las claves públicas del proyecto, que quedan en caché) en vez
 * de preguntarle al servidor de Supabase en cada pantalla. Es igual de seguro
 * y se ahorra un viaje de red por pedido.
 */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");
  const user = { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" };
  return { user, supabase };
});

const BOOKING_COLUMNS =
  "id, property_id, check_in, check_out, source, origin, guest_name, guest_phone, guests_count, currency, total_price, deposit, notes, status";

function toBooking(row: Record<string, unknown>): Booking {
  return {
    ...(row as Booking),
    total_price: row.total_price == null ? null : Number(row.total_price),
    deposit: Number(row.deposit ?? 0),
  };
}

export async function getProperties(opts: { includeInactive?: boolean } = {}): Promise<Property[]> {
  const { supabase } = await requireUser();
  let q = supabase
    .from("properties")
    .select("id, name, color, address, active, sort_order")
    .order("sort_order")
    .order("name");
  if (!opts.includeInactive) q = q.eq("active", true);
  const { data, error } = await q;
  if (error) throw new Error(`No se pudieron leer las propiedades: ${error.message}`);
  return data ?? [];
}

/** Reservas no canceladas que tocan el rango [from, to). */
export async function getBookingsInRange(from: string, to: string): Promise<Booking[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("bookings")
    .select(BOOKING_COLUMNS)
    .neq("status", "cancelada")
    .lt("check_in", to)
    .gt("check_out", from)
    .order("check_in");
  if (error) throw new Error(`No se pudieron leer las reservas: ${error.message}`);
  return (data ?? []).map(toBooking);
}

export async function getBooking(id: string): Promise<Booking | null> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("bookings").select(BOOKING_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error(`No se pudo leer la reserva: ${error.message}`);
  return data ? toBooking(data) : null;
}

/** Primera reserva confirmada que se superpone en la misma propiedad, si hay. */
export async function findOverlap(
  propertyId: string,
  checkIn: string,
  checkOut: string,
  excludeId?: string,
): Promise<Pick<Booking, "id" | "guest_name" | "check_in" | "check_out"> | null> {
  const { supabase } = await requireUser();
  let q = supabase
    .from("bookings")
    .select("id, guest_name, check_in, check_out")
    .eq("property_id", propertyId)
    .eq("status", "confirmada")
    .lt("check_in", checkOut)
    .gt("check_out", checkIn)
    .limit(1);
  if (excludeId) q = q.neq("id", excludeId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data?.[0] ?? null;
}

/** Reservas en conflicto que todavía no terminaron. */
export async function getConflicts(today: string): Promise<Booking[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("bookings")
    .select(BOOKING_COLUMNS)
    .eq("status", "conflicto")
    .gt("check_out", today)
    .order("check_in");
  if (error) throw new Error(`No se pudieron leer los conflictos: ${error.message}`);
  return (data ?? []).map(toBooking);
}

export type IcalSource = {
  id: string;
  property_id: string;
  platform: "airbnb" | "booking" | "otro";
  url: string;
  last_synced_at: string | null;
  last_error: string | null;
};

export async function getIcalSources(): Promise<IcalSource[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("ical_sources")
    .select("id, property_id, platform, url, last_synced_at, last_error");
  if (error) throw new Error(`No se pudieron leer los links iCal: ${error.message}`);
  return data ?? [];
}

/** Token del link público de exportación de cada propiedad. */
export async function getExportTokens(): Promise<Map<string, string>> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("properties").select("id, export_token");
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map((r) => [r.id, r.export_token]));
}

/**
 * Avisos importantes: reservas que Airbnb o Booking todavía no leyeron.
 * Si falta correr la migración 0004, no muestra nada en vez de romper la pantalla.
 */
export const getNotifications = cache(async (today: string): Promise<Notification[]> => {
  const { supabase } = await requireUser();
  const [bookings, fetches, sources, properties] = await Promise.all([
    supabase
      .from("bookings")
      .select("id, property_id, guest_name, check_in, check_out, source, export_changed_at")
      .in("status", ["confirmada", "conflicto"])
      .gt("check_out", today),
    supabase.from("ical_export_fetches").select("property_id, platform, last_fetched_at"),
    supabase.from("ical_sources").select("property_id, platform"),
    supabase.from("properties").select("id, name").eq("active", true),
  ]);
  if (bookings.error || fetches.error || sources.error || properties.error) return [];
  return computeNotifications({
    bookings: bookings.data ?? [],
    fetches: fetches.data ?? [],
    sources: sources.data ?? [],
    properties: properties.data ?? [],
  });
});
