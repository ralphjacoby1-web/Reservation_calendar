import Link from "next/link";
import { GridView } from "@/components/calendar/grid-view";
import { MonthView } from "@/components/calendar/month-view";
import { ConflictsBanner } from "@/components/calendar/conflicts-banner";
import { Legend } from "@/components/calendar/legend";
import { buttonClass, Callout, NudgeIcon } from "@/components/ui";
import { ChevronLeftIcon, ChevronRightIcon, HomeIcon, PlusIcon } from "@/components/ui/icons";
import { getBookingsInRange, getConflicts, getProperties } from "@/lib/data";
import { addDays, formatMonth, isMonth, monthEnd, monthOf, monthStart, shiftMonth, todayAR } from "@/lib/dates";

type View = "grilla" | "mes";

const chip = (active: boolean) =>
  `inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors duration-150 ease-out ${
    active
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border bg-surface-2 text-muted hover:border-border-strong hover:text-foreground"
  }`;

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

  const seg = (active: boolean) =>
    `inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm transition-colors duration-150 ease-out ${
      active
        ? "bg-surface-3 font-medium text-foreground shadow-sm ring-1 ring-border/80"
        : "text-muted hover:text-foreground"
    }`;
  const iconBtn =
    "grid size-9 place-items-center rounded-lg border border-border bg-surface-2 text-muted transition-colors duration-150 hover:border-border-strong hover:bg-surface-3 hover:text-foreground";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Link href={href({ mes: shiftMonth(month, -1) })} className={iconBtn} aria-label="Mes anterior">
            <ChevronLeftIcon />
          </Link>
          <Link href={href({ mes: monthOf(today) })} className={buttonClass("secondary", "px-3")}>
            Hoy
          </Link>
          <Link href={href({ mes: shiftMonth(month, 1) })} className={iconBtn} aria-label="Mes siguiente">
            <ChevronRightIcon />
          </Link>
        </div>
        <h1 className="min-w-48 text-2xl font-semibold tracking-tight">{formatMonth(month)}</h1>

        <div className="ml-auto flex flex-wrap items-center gap-3">
          <div className="flex gap-0.5 rounded-lg bg-white/[0.06] p-0.5" role="tablist" aria-label="Vista">
            <Link
              href={href({ vista: "grilla" })}
              className={seg(view === "grilla")}
              aria-current={view === "grilla" ? "page" : undefined}
            >
              Grilla
            </Link>
            <Link
              href={href({ vista: "mes" })}
              className={seg(view === "mes")}
              aria-current={view === "mes" ? "page" : undefined}
            >
              Mes
            </Link>
          </div>
          <Link href="/reservas/nueva" className={buttonClass("primary")}>
            <NudgeIcon>
              <PlusIcon />
            </NudgeIcon>
            Nueva reserva
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {allProperties.length > 1 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-subtle">Propiedad</span>
            <Link href={href({ propiedad: null })} className={chip(!sp.propiedad)}>
              Todas
            </Link>
            {allProperties.map((p) => (
              <Link key={p.id} href={href({ propiedad: p.id })} className={chip(sp.propiedad === p.id)}>
                <span className="size-2 rounded-full" style={{ background: p.color }} />
                {p.name}
              </Link>
            ))}
          </div>
        ) : (
          <span />
        )}
        <Legend />
      </div>

      <ConflictsBanner conflicts={conflicts} properties={allProperties} />

      {allProperties.length === 0 && (
        <Callout tone="accent" icon={<HomeIcon className="size-4 text-accent" />}>
          Todavía no hay propiedades cargadas, por eso el calendario está vacío.{" "}
          <Link href="/propiedades" className="font-medium underline underline-offset-2">
            Agregá la primera propiedad
          </Link>{" "}
          y después tocá un día para cargar una reserva.
        </Callout>
      )}
      {view === "grilla" && allProperties.length > 0 ? (
        <>
          <GridView month={month} today={today} properties={properties} bookings={bookings} />
          <p className="text-xs text-subtle">
            Tocá un día vacío para cargar una reserva, o una reserva para verla o editarla.
          </p>
        </>
      ) : (
        <MonthView month={month} today={today} properties={properties} bookings={bookings} />
      )}
    </div>
  );
}
