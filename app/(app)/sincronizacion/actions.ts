"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/data";
import { todayAR } from "@/lib/dates";
import { syncAllSources, type SourceResult } from "@/lib/ical/sync";
import { SOURCE_LABELS, type BookingSource } from "@/lib/types";

export type SourceFormState = { errors: string[]; message?: string } | null;
export type SyncState = { results: SourceResult[]; at: string } | { error: string } | null;

const PLATFORMS = ["airbnb", "booking"] as const;

function checkUrl(raw: string): string | null {
  try {
    // Algunos links vienen como webcal://, que es lo mismo que https://
    const u = new URL(raw.replace(/^webcal:\/\//i, "https://"));
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Guarda (o borra, si queda vacío) el link iCal de una plataforma y sincroniza esa propiedad. */
export async function saveSource(_prev: SourceFormState, formData: FormData): Promise<SourceFormState> {
  const { supabase } = await requireUser();
  const propertyId = String(formData.get("property_id") ?? "");
  const platform = String(formData.get("platform") ?? "") as BookingSource;
  const raw = String(formData.get("url") ?? "").trim();
  if (!propertyId || !(PLATFORMS as readonly string[]).includes(platform)) return { errors: ["Datos inválidos."] };
  const label = SOURCE_LABELS[platform];

  if (raw === "") {
    // Quitar el link saca del calendario las reservas futuras que venían de ahí.
    const { error } = await supabase.from("ical_sources").delete().eq("property_id", propertyId).eq("platform", platform);
    if (error) return { errors: [`No se pudo quitar el link: ${error.message}`] };
    await supabase
      .from("bookings")
      .update({ status: "cancelada" })
      .eq("property_id", propertyId)
      .eq("source", platform)
      .neq("status", "cancelada")
      .gt("check_out", todayAR());
    revalidatePath("/sincronizacion");
    revalidatePath("/calendario");
    return { errors: [], message: `Se quitó el link de ${label}.` };
  }

  const url = checkUrl(raw);
  if (!url) return { errors: [`El link de ${label} no parece válido. Tiene que empezar con https://`] };
  if (platform === "airbnb" && !/airbnb\./i.test(url)) {
    return { errors: ["Ese link no es de Airbnb. Copiá el de Airbnb → Calendario → Disponibilidad → Exportar calendario."] };
  }
  if (platform === "booking" && !/booking\.com/i.test(url)) {
    return { errors: ["Ese link no es de Booking. Copiá el de Booking → Tarifas y disponibilidad → Sincronizar calendarios → Exportar."] };
  }
  if (/\/api\/ical\//.test(url)) {
    return { errors: ["Ese es el link de esta app. Acá va el link que te da la plataforma."] };
  }

  const { error } = await supabase
    .from("ical_sources")
    .upsert({ property_id: propertyId, platform, url, last_error: null }, { onConflict: "property_id,platform" });
  if (error) return { errors: [`No se pudo guardar: ${error.message}`] };

  const results = await syncAllSources({ propertyId });
  revalidatePath("/sincronizacion");
  revalidatePath("/calendario");
  const mine = results.find((r) => r.platform === platform);
  if (mine && !mine.ok) {
    return { errors: [`Se guardó el link, pero no se pudo leer: ${mine.error}`] };
  }
  return { errors: [], message: `Listo. Se leyeron las reservas de ${label}.` };
}

/** Botón "Sincronizar ahora": todas las propiedades. */
export async function syncNow(): Promise<SyncState> {
  await requireUser();
  try {
    const results = await syncAllSources();
    revalidatePath("/sincronizacion");
    revalidatePath("/calendario");
    return { results, at: new Date().toISOString() };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}
