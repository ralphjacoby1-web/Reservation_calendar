import { getNotifications } from "@/lib/data";
import { todayAR } from "@/lib/dates";

// Avisos para la campana (se piden cada 5 minutos desde la app abierta).
export async function GET() {
  const items = await getNotifications(todayAR());
  return Response.json(items, { headers: { "cache-control": "no-store" } });
}
