import { createAdminClient } from "@/lib/supabase/admin";
import { todayAR, addDays } from "@/lib/dates";
import { bookingsForTarget, buildIcs, EXPORT_TARGETS, type ExportBooking, type ExportTarget } from "@/lib/ical/export";

// Link público que se pega en Airbnb / Booking: /api/ical/<token>/airbnb.ics
export async function GET(_req: Request, { params }: { params: Promise<{ token: string; file: string }> }) {
  const { token, file } = await params;
  const target = file.replace(/\.ics$/i, "") as ExportTarget;
  if (!/^[0-9a-f]{32}$/i.test(token) || !EXPORT_TARGETS.includes(target)) {
    return new Response("No encontrado", { status: 404 });
  }

  const db = createAdminClient();
  const { data: property } = await db.from("properties").select("id, name").eq("export_token", token).maybeSingle();
  if (!property) return new Response("No encontrado", { status: 404 });

  // Desde hace 30 días en adelante (las plataformas no necesitan el pasado).
  const { data, error } = await db
    .from("bookings")
    .select("id, check_in, check_out, source")
    .eq("property_id", property.id)
    .in("status", ["confirmada", "conflicto"])
    .gt("check_out", addDays(todayAR(), -30))
    .order("check_in");
  if (error) return new Response("Error al leer las reservas", { status: 500 });

  const body = buildIcs(property.name, bookingsForTarget(target, (data ?? []) as ExportBooking[]));
  return new Response(body, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `inline; filename="${target}.ics"`,
      "cache-control": "no-store",
    },
  });
}
