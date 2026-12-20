"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { parseBookingForm } from "@/lib/booking-form";
import { findOverlap, getProperties, requireUser } from "@/lib/data";
import { formatDate, monthOf } from "@/lib/dates";
import { notifyNewManualBooking } from "@/lib/whatsapp";

export type FormState = { errors: string[] } | null;

const EXCLUSION_VIOLATION = "23P01";

export async function saveBooking(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, supabase } = await requireUser();
  const id = String(formData.get("id") ?? "") || undefined;

  const parsed = parseBookingForm(formData);
  if (!parsed.ok) return { errors: parsed.errors };
  const b = parsed.data;

  if (id) {
    const { data: existing, error: readError } = await supabase
      .from("bookings")
      .select("source, check_in")
      .eq("id", id)
      .maybeSingle();
    if (readError || !existing) return { errors: ["No se encontró la reserva."] };
    if (existing.source !== "manual") {
      // Importada: las fechas y la propiedad vienen de la plataforma; el resto se puede completar.
      const { error } = await supabase
        .from("bookings")
        .update({
          guest_name: b.guest_name,
          guest_phone: b.guest_phone,
          guests_count: b.guests_count,
          currency: b.currency,
          total_price: b.total_price,
          deposit: b.deposit,
          notes: b.notes,
        })
        .eq("id", id);
      if (error) return { errors: [`No se pudo guardar: ${error.message}`] };
      revalidatePath("/calendario");
      redirect(`/calendario?mes=${monthOf(existing.check_in)}`);
    }
  }

  const overlap = await findOverlap(b.property_id, b.check_in, b.check_out, id);
  if (overlap) {
    const props = await getProperties({ includeInactive: true });
    const name = props.find((p) => p.id === b.property_id)?.name ?? "esa propiedad";
    return {
      errors: [
        `Ya hay una reserva en ${name} del ${formatDate(overlap.check_in)} al ${formatDate(overlap.check_out)} (${overlap.guest_name}).`,
      ],
    };
  }

  const row = { ...b };
  const { error } = id
    ? await supabase.from("bookings").update(row).eq("id", id).eq("source", "manual")
    : await supabase.from("bookings").insert({ ...row, source: "manual", created_by: user.id });

  if (error) {
    if (error.code === EXCLUSION_VIOLATION) {
      return { errors: ["Las fechas se superponen con otra reserva de la misma propiedad."] };
    }
    return { errors: [`No se pudo guardar: ${error.message}`] };
  }

  // Reserva manual nueva: aviso por WhatsApp para bloquear las fechas en Airbnb / Booking.
  if (!id) {
    after(() =>
      notifyNewManualBooking({
        propertyId: b.property_id,
        guestName: b.guest_name,
        checkIn: b.check_in,
        checkOut: b.check_out,
      }),
    );
  }

  revalidatePath("/calendario");
  redirect(`/calendario?mes=${monthOf(b.check_in)}`);
}

export async function deleteBooking(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const id = String(formData.get("id") ?? "");
  const month = String(formData.get("mes") ?? "");
  // Solo se borran las manuales; las importadas se manejan desde su plataforma.
  const { error } = await supabase.from("bookings").delete().eq("id", id).eq("source", "manual");
  if (error) throw new Error(`No se pudo borrar: ${error.message}`);
  revalidatePath("/calendario");
  redirect(month ? `/calendario?mes=${month}` : "/calendario");
}
