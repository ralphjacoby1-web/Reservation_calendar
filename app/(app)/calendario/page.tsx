import Link from "next/link";
import { GridView } from "@/components/calendar/grid-view";
import { MonthView } from "@/components/calendar/month-view";
import { ConflictsBanner } from "@/components/calendar/conflicts-banner";
import { Legend } from "@/components/calendar/legend";
import { getBookingsInRange, getConflicts, getProperties } from "@/lib/data";
import { addDays, formatMonth, isMonth, monthEnd, monthOf, monthStart, shiftMonth, todayAR } from "@/lib/dates";

type View = "grilla" | "mes";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string; vista?: string; propiedad?: string }>;
}) {
  const sp = await searchParams;
  const today = todayAR();
  const month = sp.mes && isMonth(sp.mes) ? sp.mes : monthOf(today);
  const view: View = sp.vista === "mes" ? "mes" : "grilla";

  // Las tres consultas en paralelo. La vista mensual muestra hasta 6 días antes y después del mes.
  const [allProperties, bookings, conflicts] = await Promise.all([
    getProperties(),
    getBookingsInRange(addDays(monthStart(month), -7), addDays(monthEnd(month), 7)),
    getConflicts(today),
  ]);
  const properties = sp.propiedad ? allProperties.filter((p) => p.id === sp.propiedad) : allProperties;

  const href = (changes: Partial<{ mes: string; vista: View; propiedad: string | null }>) => {
    const params = new URLSearchParams();
    params.set("mes", changes.mes ?? month);
    const v = changes.vista ?? view;
    if (v !== "grilla") params.set("vista", v);
    const prop = changes.propiedad === undefined ? sp.propiedad : changes.propiedad;
    if (prop) params.set("propiedad", prop);
    return `/calendario?${params}`;
  };

  const tab = (active: boolean) =>
    `rounded-md px-3 py-1.5 text-sm ${active ? "bg-primary text-primary-foreground" : "hover:bg-background"}`;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <Link href={href({ mes: shiftMonth(month, -1) })} className={tab(false)} aria-label="Mes anterior">
            ‹
          </Link>
          <Link href={href({ mes: monthOf(today) })} className={tab(false)}>
            Hoy
          </Link>
          <Link href={href({ mes: shiftMonth(month, 1) })} className={tab(false)} aria-label="Mes siguiente">
            ›
          </Link>
        </div>
        <h1 className="min-w-48 text-2xl font-semibold">{formatMonth(month)}</h1>

        <div className="flex gap-1 rounded-lg border border-border bg-surface p-1">
          <Link href={href({ vista: "grilla" })} className={tab(view === "grilla")}>
            Grilla
          </Link>
          <Link href={href({ vista: "mes" })} className={tab(view === "mes")}>
            Mes
          </Link>
        </div>

        {allProperties.length > 1 && (
          <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-surface p-1">
            <Link href={href({ propiedad: null })} className={tab(!sp.propiedad)}>
              Todas
            </Link>
            {allProperties.map((p) => (
              <Link key={p.id} href={href({ propiedad: p.id })} className={`${tab(sp.propiedad === p.id)} flex items-center gap-1.5`}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                {p.name}
              </Link>
            ))}
          </div>
        )}

        <Link href="/reservas/nueva" className="ml-auto rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
          + Nueva reserva
        </Link>
      </div>

      <ConflictsBanner conflicts={conflicts} properties={allProperties} />

      {allProperties.length === 0 && (
        <div className="mb-4 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm">
          Todavía no hay propiedades cargadas, por eso el calendario está vacío.{" "}
          <Link href="/propiedades" className="font-medium text-primary underline">
            Agregá la primera propiedad
          </Link>{" "}
          y después tocá un día para cargar una reserva.
        </div>
      )}
      {view === "grilla" && allProperties.length > 0 ? (
        <>
          <GridView month={month} today={today} properties={properties} bookings={bookings} />
          <p className="mt-2 text-xs text-muted">Tocá un día vacío para cargar una reserva, o una reserva para verla o editarla.</p>
        </>
      ) : (
        <MonthView month={month} today={today} properties={properties} bookings={bookings} />
      )}
      <div className="mt-3">
        <Legend />
      </div>
    </div>
  );
}
