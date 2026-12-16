import Link from "next/link";
import { Card, ColorDot, Disclosure, glass, PageTitle, SectionTitle } from "@/components/ui";
import { ChevronLeftIcon, ChevronRightIcon, InfoIcon } from "@/components/ui/icons";
import { getBookingsInRange, getProperties } from "@/lib/data";
import { formatMonth, todayAR } from "@/lib/dates";
import {
  countBookings,
  formatPercent,
  type Occupancy,
  occupancy,
  REPORT_SOURCES,
  reportProperties,
} from "@/lib/reports";
import { SOURCE_LABELS } from "@/lib/types";

const th = "px-4 py-2.5 text-right text-xs font-medium text-subtle first:text-left whitespace-nowrap";
const td = "px-4 py-2.5 text-right tabular-nums first:text-left";
const row = "border-b border-[#ece7df] transition-colors duration-150 hover:bg-black/[0.02]";
const totalRow = "font-semibold bg-[#f7f5f2]/80";
const thead = "border-y border-border bg-[#f7f5f2]/80";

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

  const yearLink = (y: number, label: React.ReactNode, aria?: string) => (
    <Link
      href={`/reportes?anio=${y}`}
      aria-label={aria}
      className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-border bg-white/80 px-2.5 text-sm text-muted transition-colors duration-150 hover:border-border-strong hover:bg-white hover:text-foreground"
    >
      {label}
    </Link>
  );
  const pct = (o: Occupancy) => (o.available ? Math.round((o.nights / o.available) * 100) : 0);
  const bar = (o: Occupancy, color: string) => (
    <span className="mt-1 block h-1 w-full overflow-hidden rounded-full bg-black/[0.06]">
      <span className="block h-full rounded-full" style={{ width: `${pct(o)}%`, background: color }} />
    </span>
  );

  return (
    <div className="max-w-6xl space-y-6">
      <PageTitle
        description="Cantidad de reservas por mes y ocupación de cada propiedad."
        actions={
          <div className="flex items-center gap-1.5">
            {yearLink(year - 1, <ChevronLeftIcon />, "Año anterior")}
            <span className="min-w-16 text-center text-lg font-semibold tabular-nums">{year}</span>
            {yearLink(year + 1, <ChevronRightIcon />, "Año siguiente")}
            {year !== currentYear && yearLink(currentYear, "Este año")}
          </div>
        }
      >
        Reportes
      </PageTitle>

      {properties.length === 0 && <Card className="text-sm">Todavía no hay propiedades cargadas.</Card>}

      {/* Resumen */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`rounded-2xl p-5 ${glass}`}>
          <p className="text-xs font-medium text-subtle">Reservas en {year}</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{totals.total}</p>
          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted tabular-nums">
            {sources.map((s) => (
              <span key={s}>
                {SOURCE_LABELS[s]} <b className="font-semibold text-foreground">{totals.bySource[s]}</b>
              </span>
            ))}
          </p>
        </div>
        {properties.map((p) => {
          const o = occ.get(p.id)!.get(String(year))!;
          return (
            <div key={p.id} className={`rounded-2xl p-5 ${glass}`}>
              <p className="flex items-center gap-2 text-xs font-medium text-subtle">
                <ColorDot color={p.color} />
                <span className="truncate">Ocupación · {p.name}</span>
              </p>
              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{formatPercent(o)}</p>
              <p className="mt-1 text-xs text-muted tabular-nums">
                {o.nights} de {o.available} noches · {totals.byProperty[p.id] ?? 0} reservas
              </p>
              <span className="mt-2 block">
                {bar(o, p.color)}
              </span>
            </div>
          );
        })}
      </div>

      <Card flush>
        <div className="px-5 pt-5">
          <SectionTitle hint="Cada reserva cuenta en el mes en que llega el huésped. No se cuentan las canceladas.">
            Cantidad de reservas
          </SectionTitle>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-t border-border text-[11px] tracking-wider text-subtle uppercase">
                <th className="px-4 pt-2.5 pb-1 text-left font-semibold" />
                {properties.length > 0 && (
                  <th
                    colSpan={properties.length}
                    className="border-l border-border/70 px-4 pt-2.5 pb-1 text-right font-semibold"
                  >
                    Por propiedad
                  </th>
                )}
                <th
                  colSpan={sources.length}
                  className="border-l border-border/70 px-4 pt-2.5 pb-1 text-right font-semibold"
                >
                  Por plataforma
                </th>
                <th className="border-l border-border/70 px-4 pt-2.5 pb-1" />
              </tr>
              <tr className={thead}>
                <th className={th}>Mes</th>
                {properties.map((p, i) => (
                  <th key={p.id} className={`${th} ${i === 0 ? "border-l border-border/70" : ""}`}>
                    <span className="inline-flex items-center gap-1.5">
                      <ColorDot color={p.color} className="size-2" />
                      {p.name}
                    </span>
                  </th>
                ))}
                {sources.map((s, i) => (
                  <th key={s} className={`${th} ${i === 0 ? "border-l border-border/70" : ""}`}>
                    {SOURCE_LABELS[s]}
                  </th>
                ))}
                <th className={`${th} border-l border-border/70 text-foreground`}>Total</th>
              </tr>
            </thead>
            <tbody>
              {[...rows, totals].map((r) => (
                <tr key={r.month} className={r === totals ? totalRow : row}>
                  <td className={td}>{r === totals ? "Total del año" : monthName(r.month)}</td>
                  {properties.map((p, i) => (
                    <td key={p.id} className={`${td} ${i === 0 ? "border-l border-border/70" : ""}`}>
                      {r.byProperty[p.id] ?? 0}
                    </td>
                  ))}
                  {sources.map((s, i) => (
                    <td key={s} className={`${td} text-muted ${i === 0 ? "border-l border-border/70" : ""}`}>
                      {r.bySource[s]}
                    </td>
                  ))}
                  <td className={`${td} border-l border-border/70 font-semibold`}>{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card flush>
        <div className="px-5 pt-5">
          <SectionTitle hint="Noches ocupadas sobre noches del mes.">Ocupación</SectionTitle>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={thead}>
                <th className={th}>Mes</th>
                {properties.map((p) => (
                  <th key={p.id} className={th}>
                    <span className="inline-flex items-center gap-1.5">
                      <ColorDot color={p.color} className="size-2" />
                      {p.name}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...rows.map((r) => r.month), String(year)].map((m) => (
                <tr key={m} className={m === String(year) ? totalRow : row}>
                  <td className={td}>{m === String(year) ? "Todo el año" : monthName(m)}</td>
                  {properties.map((p) => {
                    const o = occ.get(p.id)!.get(m)!;
                    return (
                      <td key={p.id} className={td}>
                        <span className="ml-auto block w-36">
                          <span className="flex items-baseline justify-end gap-1.5">
                            {formatPercent(o)}
                            <span className="text-xs font-normal text-subtle">
                              ({o.nights}/{o.available})
                            </span>
                          </span>
                          {bar(o, p.color)}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Disclosure
        className="bg-white/70 backdrop-blur-md"
        title={
          <span className="flex items-center gap-2">
            <InfoIcon className="size-4 text-subtle" />
            Cómo se calculan los números
          </span>
        }
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
          <li>Cada reserva cuenta en el mes en que llega el huésped. No se cuentan las canceladas.</li>
          <li>Las columnas de propiedades y las de plataformas son dos formas de ver el mismo total.</li>
          <li>
            Ocupación: noches ocupadas sobre noches del mes. Si una estadía pasa de un mes al otro, cada mes cuenta solo
            sus noches.
          </li>
        </ul>
      </Disclosure>
    </div>
  );
}
