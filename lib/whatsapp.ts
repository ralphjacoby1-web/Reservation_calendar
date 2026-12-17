import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/dates";

// Mensajes de WhatsApp a un solo número (el de la dueña) con CallMeBot, que es gratis.
// Configuración: variables CALLMEBOT_PHONE (con código de país, ej. +5491122334455)
// y CALLMEBOT_APIKEY (la que manda CallMeBot por WhatsApp al darle permiso). Ver README.
// Si no están cargadas, no se manda nada.

const ENDPOINT = "https://api.callmebot.com/whatsapp.php";

export function whatsappConfigured(): boolean {
  return Boolean(process.env.CALLMEBOT_PHONE && process.env.CALLMEBOT_APIKEY);
}

export async function sendWhatsapp(text: string): Promise<boolean> {
  const phone = process.env.CALLMEBOT_PHONE;
  const apikey = process.env.CALLMEBOT_APIKEY;
  if (!phone || !apikey) return false;
  const url = `${ENDPOINT}?${new URLSearchParams({ phone, text, apikey })}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: "no-store" });
    if (!res.ok) console.error(`WhatsApp: CallMeBot respondió ${res.status}`);
    return res.ok;
  } catch (e) {
    console.error("WhatsApp: no se pudo mandar el mensaje", e);
    return false;
  }
}

/** Texto del aviso de reserva manual nueva. */
export function newBookingMessage(b: {
  propertyName: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
  platforms: string[];
}): string {
  const where = b.platforms.length ? b.platforms.join(" y ") : "Airbnb y/o Booking";
  return [
    `Nueva reserva en ${b.propertyName}: ${b.guestName}, del ${formatDate(b.checkIn)} al ${formatDate(b.checkOut)}.`,
    `Marcá esas fechas como ocupadas en ${where}.`,
  ].join("\n");
}

/** Se llama después de guardar una reserva manual nueva (no demora la pantalla). */
export async function notifyNewManualBooking(b: {
  propertyId: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
}): Promise<void> {
  if (!whatsappConfigured()) return;
  const db = createAdminClient();
  const [{ data: property }, { data: sources }] = await Promise.all([
    db.from("properties").select("name").eq("id", b.propertyId).maybeSingle(),
    db.from("ical_sources").select("platform").eq("property_id", b.propertyId),
  ]);
  const names: Record<string, string> = { airbnb: "Airbnb", booking: "Booking" };
  const platforms = (sources ?? []).map((s) => names[s.platform]).filter(Boolean);
  await sendWhatsapp(
    newBookingMessage({
      propertyName: property?.name ?? "una propiedad",
      guestName: b.guestName,
      checkIn: b.checkIn,
      checkOut: b.checkOut,
      platforms,
    }),
  );
}
