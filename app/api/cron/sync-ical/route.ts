import { timingSafeEqual } from "node:crypto";
import { syncAllSources } from "@/lib/ical/sync";

// La llama Supabase (pg_cron) cada hora con "Authorization: Bearer <CRON_SECRET>".
export const maxDuration = 60;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const given = Buffer.from(header.replace(/^Bearer\s+/i, ""));
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function handle(request: Request) {
  if (!process.env.CRON_SECRET) {
    return Response.json({ error: "Falta la variable CRON_SECRET en Vercel." }, { status: 500 });
  }
  if (!authorized(request)) return Response.json({ error: "No autorizado" }, { status: 401 });
  const results = await syncAllSources();
  const failed = results.filter((r) => !r.ok).length;
  return Response.json({ ok: failed === 0, sources: results.length, failed, results });
}

export const POST = handle;
export const GET = handle;
