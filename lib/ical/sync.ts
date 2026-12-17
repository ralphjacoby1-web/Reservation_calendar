import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { todayAR } from "@/lib/dates";
import { parseIcs, toImportEvents } from "@/lib/ical/parse";
import { isAllowedSourceUrl } from "@/lib/ical/source-url";
import type { BookingSource } from "@/lib/types";

export type SourceResult = {
  source_id: string;
  property_id: string;
  platform: BookingSource;
  ok: boolean;
  new?: number;
  changed?: number;
  removed?: number;
  skipped?: number;
  error?: string;
};

const FETCH_TIMEOUT_MS = 20_000;
// Un calendario real pesa unos pocos KB; esto corta archivos absurdos.
const MAX_BYTES = 5 * 1024 * 1024;

async function readLimited(res: Response): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new Error("El calendario de la plataforma es demasiado grande.");
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

async function download(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "user-agent": "reservation-calendar/1.0 (+ical sync)", accept: "text/calendar, */*" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    cache: "no-store",
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`La plataforma respondió ${res.status} ${res.statusText}`.trim());
  return readLimited(res);
}

function friendly(err: unknown): string {
  if (err instanceof Error) {
    if (err.name === "TimeoutError") return "La plataforma tardó demasiado en responder.";
    return err.message;
  }
  return String(err);
}

/** Sincroniza todas las fuentes iCal (o solo las de una propiedad). Nunca lanza error. */
export async function syncAllSources(opts: { propertyId?: string } = {}): Promise<SourceResult[]> {
  const db = createAdminClient();
  let q = db.from("ical_sources").select("id, property_id, platform, url");
  if (opts.propertyId) q = q.eq("property_id", opts.propertyId);
  const { data: sources, error } = await q;
  if (error) throw new Error(`No se pudieron leer las fuentes iCal: ${error.message}`);

  const today = todayAR();
  // De a una por vez: son pocas y así no se pisan entre sí en la misma propiedad.
  const results: SourceResult[] = [];
  for (const s of sources ?? []) {
    const base = { source_id: s.id, property_id: s.property_id, platform: s.platform as BookingSource };
    try {
      // Se vuelve a revisar acá porque la tabla también se puede cargar por fuera de la app.
      if (!isAllowedSourceUrl(base.platform, s.url)) {
        throw new Error("El link guardado no es un link https de Airbnb o Booking. Volvé a pegarlo.");
      }
      const text = await download(s.url);
      const events = toImportEvents(base.platform, parseIcs(text));
      const { data, error: rpcError } = await db.rpc("apply_ical_events", {
        p_source_id: s.id,
        p_events: events,
        p_today: today,
      });
      if (rpcError) throw new Error(`Error al guardar: ${rpcError.message}`);
      results.push({ ...base, ok: true, ...(data as object) });
    } catch (err) {
      const message = friendly(err);
      await db.from("ical_sources").update({ last_error: message }).eq("id", s.id);
      await db.from("sync_runs").insert({ source_id: s.id, ok: false, error: message });
      results.push({ ...base, ok: false, error: message });
    }
  }

  // Se guardan solo los últimos 30 días de historial.
  const cutoff = new Date(Date.now() - 30 * 86_400_000).toISOString();
  await db.from("sync_runs").delete().lt("started_at", cutoff);
  return results;
}
