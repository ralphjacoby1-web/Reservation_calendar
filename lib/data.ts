import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Booking, Property } from "@/lib/types";

/** Usuario logueado o redirige al login. Usar en páginas y acciones. */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { user: data.user, supabase };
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
