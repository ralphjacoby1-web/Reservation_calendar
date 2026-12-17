import Link from "next/link";
import { Fragment } from "react";
import { Card, ColorDot, Disclosure, PageTitle, SectionTitle } from "@/components/ui";
import { ChevronLeftIcon, ChevronRightIcon, InfoIcon } from "@/components/ui/icons";
import { getBookingsInRange, getProperties } from "@/lib/data";
import { AreaChart } from "@/components/charts/area-chart";
import { niceMax } from "@/components/charts/scale";
import { BarChart, SERIES_SHADES } from "@/components/charts/bar-chart";
import { addDays, formatMonth, monthOf, shiftMonth, todayAR } from "@/lib/dates";
import { type Currency, formatMoney } from "@/lib/money";
import {
  countBookings,
  FILTER_LABELS,
  filterBookings,
  formatPercent,
  income,
  kpis,
  type Occupancy,
  occupancy,
  parseFilter,
  REPORT_FILTERS,
  REPORT_SOURCE_LABELS as SOURCE_LABELS,
  REPORT_SOURCES,
  reportProperties,
} from "@/lib/reports";
import { SOURCE_COLORS } from "@/lib/types";

// La primera columna (el mes) queda fija al deslizar la tabla en el celular.
const firstCol = "first:sticky first:left-0 first:z-10 first:bg-surface";
const th = `px-4 py-2.5 text-right text-xs font-medium text-subtle first:text-left whitespace-nowrap ${firstCol}`;
const td = `px-4 py-2.5 text-right tabular-nums first:text-left whitespace-nowrap ${firstCol}`;
const row = "border-b border-border/70 transition-colors duration-150 hover:bg-white/[0.03]";
const totalRow = "font-semibold bg-surface-2 [&>*:first-child]:bg-surface-2";
const thead = "border-y border-border bg-surface-2 [&>*:first-child]:bg-surface-2";

/** Color de cada plataforma en la leyenda (las privadas no tienen uno propio). */
const SOURCE_DOT: Record<string, string> = {
  manual: "#d4d4d4",
  airbnb: SOURCE_COLORS.airbnb,
  booking: SOURCE_COLORS.booking,
  otro: SOURCE_COLORS.otro,
};

const maxDate = (a: string, b: string) => (a > b ? a : b);

/** Botonera tipo "pestañas" hecha con links (funciona sin JavaScript). */
function Segmented({ items }: { items: { href: string; label: string; active: boolean }[] }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-surface-2 p-1">
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          scroll={false}
          aria-current={it.active ? "page" : undefined}
          className={`rounded-md px-3 py-1.5 text-sm transition-colors duration-150 ${
            it.active ? "bg-white font-medium text-background" : "text-muted hover:bg-surface-3 hover:text-foreground"
          }`}
        >
          {it.label}
        </Link>
      ))}
    </div>
  );
}

function Kpi({
  label,
  value,
  delta,
  deltaText,
  hint,
}: {
  label: string;
  value: string;
  delta: number;
  deltaText: (d: number) => string;
  hint?: string;
}) {
  const tone = delta > 0 ? "text-success" : delta < 0 ? "text-danger" : "text-subtle";
  const pill = delta > 0 ? "bg-success" : delta < 0 ? "bg-danger" : "bg-subtle";
  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted">{label}</p>
        <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${tone}`}>
          <span
            className={`grid size-3.5 place-items-center rounded-full text-[9px] leading-none text-background ${pill}`}
          >
            {delta > 0 ? "↑" : delta < 0 ? "↓" : "="}
          </span>
        </span>
      </div>
      <p className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-semibold tracking-tight tabular-nums">{value}</span>
        <span className={`text-xs tabular-nums ${tone}`}>{deltaText(delta)}</span>
      </p>
      {hint && <p className="mt-1 text-[11px] text-subtle">{hint}</p>}
    </Card>
  );
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    anio?: string;
    plataforma?: string;
    vista?: string;
    moneda?: string;
  }>;
}) {
  const sp = await searchParams;
  const today = todayAR();
  const currentYear = Number(today.slice(0, 4));
  const parsed = Number(sp.anio);
  const year = Number.isInteger(parsed) && parsed >= 2000 && parsed <= 2100 ? parsed : currentYear;

  const [allProperties, bookings] = await Promise.all([
    getProperties({ includeInactive: true }),
    // Desde diciembre del año anterior (para comparar enero) y hasta 7 días después de hoy (próximas llegadas).
    getBookingsInRange(`${year - 1}-12-01`, maxDate(`${year + 1}-01-01`, addDays(today, 8))),
  ]);
  const filter = parseFilter(sp.plataforma);
  const split = filter === "todas" && sp.vista === "separadas";
  // Todo lo de abajo (tarjetas, gráficos y tablas) usa solo la plataforma elegida.
  const shown = filterBookings(bookings, filter);
  const properties = reportProperties(allProperties, bookings);
  const { rows, totals } = countBookings(shown, year);
  const money = income(bookings, year);
  const showIncome = filter === "todas" || filter === "privado";
  const currencies: Currency[] = (["ARS", "USD"] as const).filter((c) => c === "ARS" || money.totals[c].count > 0);
  const currency: Currency = sp.moneda === "USD" && currencies.includes("USD") ? "USD" : "ARS";
  const occ = occupancy(
    shown,
    properties.map((p) => p.id),
    year,
  );
  // "Otro" solo aparece si hay alguna reserva con ese origen.
  const sources = REPORT_SOURCES.filter(
    (s) => (s !== "otro" || totals.bySource.otro > 0) && filterBookings([{ source: s }], filter).length > 0,
  );
  const monthName = (m: string) => formatMonth(m).split(" ")[0];
  // Mes de las tarjetas: el actual, o diciembre si se mira otro año.
  const kpiMonth = year === currentYear ? monthOf(today) : `${year}-12`;
  const k = kpis(
    shown,
    properties.map((p) => p.id),
    kpiMonth,
    today,
  );
  const prevName = monthName(shiftMonth(kpiMonth, -1)).toLowerCase();
  const occPct = (v: number) => Math.round(v * 100);

  /** Link a Reportes cambiando solo lo que se pasa (año, plataforma, vista, moneda). */
  const href = (change: { anio?: number; plataforma?: string; vista?: string; moneda?: string }) => {
    const next = {
      anio: year === currentYear ? undefined : String(year),
      plataforma: filter === "todas" ? undefined : filter,
      vista: split ? "separadas" : undefined,
      moneda: currency === "USD" ? "USD" : undefined,
      ...Object.fromEntries(Object.entries(change).map(([key, v]) => [key, v == null ? undefined : String(v)])),
    };
    const q = new URLSearchParams(Object.entries(next).filter((e): e is [string, string] => !!e[1]));
    return q.size ? `/reportes?${q}` : "/reportes";
  };
  const yearLink = (y: number, label: React.ReactNode, aria?: string) => (
    <Link
      href={href({ anio: y })}
      aria-label={aria}
      className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-border bg-surface-2 px-2.5 text-sm text-muted transition-colors duration-150 hover:border-border-strong hover:bg-surface-3 hover:text-foreground"
    >
      {label}
    </Link>
  );
  const pct = (o: Occupancy) => (o.available ? Math.round((o.nights / o.available) * 100) : 0);
  const bar = (o: Occupancy, color: string) => (
    <span className="mt-1 block h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
      <span className="block h-full rounded-full" style={{ width: `${pct(o)}%`, background: color }} />
    </span>
  );

  return (
    <div className="max-w-6xl space-y-4 sm:space-y-6">
      <PageTitle
        description="Cantidad de reservas por mes, ocupación de cada propiedad e ingresos de las reservas privadas."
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

      {/* Filtro por plataforma */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-medium text-muted">Ver reservas de</span>
        <Segmented
          items={REPORT_FILTERS.map((f) => ({
            href: href({ plataforma: f === "todas" ? "" : f, vista: "" }),
            label: FILTER_LABELS[f],
            active: f === filter,
          }))}
        />
      </div>

      {/* Tarjetas: mes contra el anterior */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
        <Kpi
          label={`Reservas en ${monthName(kpiMonth).toLowerCase()}`}
          value={String(k.bookings.current)}
          delta={k.bookings.current - k.bookings.previous}
          deltaText={(d) => `${d > 0 ? "+" : ""}${d} vs ${prevName}`}
        />
        <Kpi
          label={`Ocupación en ${monthName(kpiMonth).toLowerCase()}`}
          value={`${occPct(k.occupancy.current)}%`}
          delta={occPct(k.occupancy.current) - occPct(k.occupancy.previous)}
          deltaText={(d) => `${d > 0 ? "+" : ""}${d} pts vs ${prevName}`}
          hint="Promedio de las propiedades"
        />
        <Kpi
          label="Llegadas en los próximos 7 días"
          value={String(k.arrivals.next7)}
          delta={k.arrivals.next7 - k.arrivals.last7}
          deltaText={(d) => `${d > 0 ? "+" : ""}${d} vs los 7 días anteriores`}
        />
      </div>

      {/* Reservas por mes */}
      <Card>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-muted">
              Reservas por mes
              {filter !== "todas" && ` de ${FILTER_LABELS[filter]}`} · {year}
            </p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{totals.total}</p>
          </div>
          <div className="flex flex-col items-end gap-3">
            {filter === "todas" && (
              <Segmented
                items={[
                  {
                    href: href({ vista: "" }),
                    label: "Juntas",
                    active: !split,
                  },
                  {
                    href: href({ vista: "separadas" }),
                    label: "Separadas",
                    active: split,
                  },
                ]}
              />
            )}
            <p className="flex flex-wrap justify-end gap-x-4 gap-y-1 text-xs text-muted tabular-nums">
              {sources.map((s) => (
                <span key={s} className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full" style={{ background: SOURCE_DOT[s] }} />
                  {SOURCE_LABELS[s]} <b className="font-semibold text-foreground">{totals.bySource[s]}</b>
                </span>
              ))}
            </p>
          </div>
        </div>
        {split ? (
          <BarChart
            categories={rows.map((r) => monthName(r.month).slice(0, 3))}
            titles={rows.map((r) => formatMonth(r.month))}
            max={niceMax(Math.max(1, ...rows.flatMap((r) => sources.map((s) => r.bySource[s]))))}
            unit=""
            height={240}
            series={sources.map((s) => ({
              name: SOURCE_LABELS[s],
              color: SOURCE_DOT[s],
              values: rows.map((r) => r.bySource[s]),
            }))}
          />
        ) : (
          <AreaChart
            seriesLabel="Reservas"
            points={rows.map((r) => ({
              label: monthName(r.month).slice(0, 3),
              title: formatMonth(r.month),
              value: r.total,
            }))}
          />
        )}
      </Card>

      {/* Ingresos: solo reservas privadas (Airbnb y Booking no mandan precios) */}
      {showIncome && (
        <Card>
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-muted">Ingresos de reservas privadas · {year}</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
                {formatMoney(money.totals[currency].total, currency)}
              </p>
              <p className="mt-1 text-xs text-subtle tabular-nums">
                Seña cobrada {formatMoney(money.totals[currency].deposit, currency)} · Saldo pendiente{" "}
                {formatMoney(money.totals[currency].pending, currency)}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              {currencies.length > 1 && (
                <Segmented
                  items={currencies.map((c) => ({
                    href: href({ moneda: c === "USD" ? "USD" : "" }),
                    label: c === "USD" ? "Dólares" : "Pesos",
                    active: c === currency,
                  }))}
                />
              )}
              <p className="max-w-64 text-right text-[11px] text-subtle">
                Airbnb y Booking no mandan precios, por eso no aparecen acá.
              </p>
            </div>
          </div>
          <AreaChart
            seriesLabel={currency === "USD" ? "Dólares" : "Pesos"}
            currency={currency}
            points={money.rows.map((r) => ({
              label: monthName(r.month).slice(0, 3),
              title: formatMonth(r.month),
              value: r[currency].total,
            }))}
          />
          {money.totals.noPrice > 0 && (
            <p className="mt-4 text-xs text-subtle">
              {money.totals.noPrice === 1
                ? "Hay 1 reserva privada sin precio cargado que no suma."
                : `Hay ${money.totals.noPrice} reservas privadas sin precio cargado que no suman.`}
            </p>
          )}
        </Card>
      )}

      {/* Ocupación por mes */}
      {properties.length > 0 && (
        <Card>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-muted">Ocupación por mes · {year}</p>
              <p className="mt-1 text-sm text-subtle">Noches ocupadas sobre noches del mes.</p>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {properties.map((p, i) => {
                const o = occ.get(p.id)!.get(String(year))!;
                return (
                  <div key={p.id} className="text-xs">
                    <p className="flex items-center gap-1.5 text-muted">
                      <span
                        className="size-2 rounded-sm"
                        style={{
                          background: SERIES_SHADES[i % SERIES_SHADES.length],
                        }}
                      />
                      {p.name}
                    </p>
                    <p className="mt-0.5 text-lg font-semibold tabular-nums">
                      {formatPercent(o)} <span className="text-xs font-normal text-subtle">en el año</span>
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
          <BarChart
            categories={rows.map((r) => monthName(r.month).slice(0, 3))}
            titles={rows.map((r) => formatMonth(r.month))}
            series={properties.map((p) => ({
              name: p.name,
              values: rows.map((r) => pct(occ.get(p.id)!.get(r.month)!)),
            }))}
          />
        </Card>
      )}

      <Card flush>
        <div className="px-4 pt-4 sm:px-5 sm:pt-5">
          <SectionTitle hint="Cada reserva cuenta en el mes en que llega el huésped. No se cuentan las canceladas.">
            Cantidad de reservas
          </SectionTitle>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-t border-border text-[11px] tracking-wider text-subtle uppercase">
                <th className="sticky left-0 z-10 bg-surface px-4 pt-2.5 pb-1 text-left font-semibold" />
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
        <div className="px-4 pt-4 sm:px-5 sm:pt-5">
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
                        <span className="ml-auto block w-28 sm:w-36">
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

      {showIncome && (
        <Card flush>
          <div className="px-4 pt-4 sm:px-5 sm:pt-5">
            <SectionTitle hint="Solo reservas privadas, por mes de llegada. Pesos y dólares por separado, sin convertir.">
              Ingresos de reservas privadas
            </SectionTitle>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-t border-border text-[11px] tracking-wider text-subtle uppercase">
                  <th className="sticky left-0 z-10 bg-surface px-4 pt-2.5 pb-1 text-left font-semibold" />
                  {currencies.map((c) => (
                    <th
                      key={c}
                      colSpan={3}
                      className="border-l border-border/70 px-4 pt-2.5 pb-1 text-right font-semibold"
                    >
                      {c === "USD" ? "Dólares" : "Pesos"}
                    </th>
                  ))}
                </tr>
                <tr className={thead}>
                  <th className={th}>Mes</th>
                  {currencies.map((c) => (
                    <Fragment key={c}>
                      <th className={`${th} border-l border-border/70`}>Precio</th>
                      <th className={th}>Seña</th>
                      <th className={th}>Saldo</th>
                    </Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...money.rows, money.totals].map((r) => (
                  <tr key={r.month} className={r === money.totals ? totalRow : row}>
                    <td className={td}>{r === money.totals ? "Total del año" : monthName(r.month)}</td>
                    {currencies.map((c) => (
                      <Fragment key={c}>
                        <td className={`${td} border-l border-border/70`}>
                          {r[c].count ? formatMoney(r[c].total, c) : "—"}
                        </td>
                        <td className={`${td} text-muted`}>{r[c].count ? formatMoney(r[c].deposit, c) : "—"}</td>
                        <td className={`${td} text-muted`}>{r[c].count ? formatMoney(r[c].pending, c) : "—"}</td>
                      </Fragment>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Disclosure
        className="bg-surface-2"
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
            Arriba podés elegir ver solo Airbnb, Booking o Privado (las que se cargan a mano). Las tarjetas, los
            gráficos y las tablas pasan a contar solo esa plataforma.
          </li>
          <li>
            Ingresos: solo de las reservas privadas, que son las que tienen precio. Saldo = precio − seña. Pesos y
            dólares van separados, sin convertir.
          </li>
          <li>
            Ocupación: noches ocupadas sobre noches del mes. Si una estadía pasa de un mes al otro, cada mes cuenta solo
            sus noches.
          </li>
        </ul>
      </Disclosure>
    </div>
  );
}
