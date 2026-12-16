import Link from "next/link";
import { Card, PageTitle } from "@/components/ui";
import { getBookingsInRange, getProperties } from "@/lib/data";
import { formatMonth, todayAR } from "@/lib/dates";
import { countBookings, formatPercent, occupancy, REPORT_SOURCES, reportProperties } from "@/lib/reports";
import { SOURCE_LABELS } from "@/lib/types";

const th = "border-b border-border px-3 py-2 text-right font-medium first:text-left";
const td = "border-b border-border px-3 py-2 text-right tabular-nums first:text-left";
const totalRow = "font-semibold bg-background";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ anio?: string }> }) {
  const sp = await searchParams;
  const currentYear = Number(todayAR().slice(0, 4));
  const parsed = Number(sp.anio);
  const year = Number.isInteger(parsed) && parsed >= 2000 && parsed <= 2100 ? parsed : currentYear;

  const [allProperties, bookings] = await Promise.all([
    getProperties({ includeInactive: true }),
    getBookingsInRange(`${year}-01-01`, `${year + 1}-01-01`),
  ]);
  const properties = reportProperties(allProperties, bookings);
  const { rows, totals } = countBookings(bookings, year);
  const occ = occupancy(
    bookings,
    properties.map((p) => p.id),
    year,
  );
  // "Otro" solo aparece si hay alguna reserva con ese origen.
  const sources = REPORT_SOURCES.filter((s) => s !== "otro" || totals.bySource.otro > 0);
  const monthName = (m: string) => formatMonth(m).split(" ")[0];

  const yearLink = (y: number, label: string) => (
    <Link href={`/reportes?anio=${y}`} className="rounded-md px-3 py-1.5 text-sm hover:bg-background">
      {label}
    </Link>
  );

  return (
    <div className="max-w-6xl space-y-6">
      <PageTitle
        actions={
          <div className="flex items-center gap-1">
            {yearLink(year - 1, "‹")}
            <span className="min-w-16 text-center text-lg font-semibold">{year}</span>
            {yearLink(year + 1, "›")}
            {year !== currentYear && yearLink(currentYear, "Este año")}
          </div>
        }
      >
        Reportes
      </PageTitle>

      {properties.length === 0 && <Card>Todavía no hay propiedades cargadas.</Card>}

      <Card className="overflow-x-auto">
        <h2 className="mb-1 text-lg font-medium">Cantidad de reservas</h2>
        <p className="mb-3 text-xs text-muted">
          Cada reserva cuenta en el mes en que llega el huésped. No se cuentan las canceladas.
        </p>
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className={th}>Mes</th>
              {properties.map((p) => (
                <th key={p.id} className={th}>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                    {p.name}
                  </span>
                </th>
              ))}
              {sources.map((s) => (
                <th key={s} className={`${th} text-muted`}>
                  {SOURCE_LABELS[s]}
                </th>
              ))}
              <th className={th}>Total</th>
            </tr>
          </thead>
          <tbody>
            {[...rows, totals].map((r) => (
              <tr key={r.month} className={r === totals ? totalRow : ""}>
                <td className={td}>{r === totals ? "Total del año" : monthName(r.month)}</td>
                {properties.map((p) => (
                  <td key={p.id} className={td}>
                    {r.byProperty[p.id] ?? 0}
                  </td>
                ))}
                {sources.map((s) => (
                  <td key={s} className={`${td} text-muted`}>
                    {r.bySource[s]}
                  </td>
                ))}
                <td className={`${td} font-semibold`}>{r.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">
          Las columnas de propiedades y las de plataformas son dos formas de ver el mismo total.
        </p>
      </Card>

      <Card className="overflow-x-auto">
        <h2 className="mb-1 text-lg font-medium">Ocupación</h2>
        <p className="mb-3 text-xs text-muted">
          Noches ocupadas sobre noches del mes. Si una estadía pasa de un mes al otro, cada mes cuenta solo sus noches.
        </p>
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className={th}>Mes</th>
              {properties.map((p) => (
                <th key={p.id} className={th}>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                    {p.name}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...rows.map((r) => r.month), String(year)].map((m) => (
              <tr key={m} className={m === String(year) ? totalRow : ""}>
                <td className={td}>{m === String(year) ? "Todo el año" : monthName(m)}</td>
                {properties.map((p) => {
                  const o = occ.get(p.id)!.get(m)!;
                  return (
                    <td key={p.id} className={td}>
                      {formatPercent(o)}{" "}
                      <span className="text-xs font-normal text-muted">
                        ({o.nights}/{o.available})
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
