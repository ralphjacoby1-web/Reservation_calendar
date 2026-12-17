import Link from "next/link";
import { cookies } from "next/headers";
import {
  CalendarViews,
  VIEW_COOKIE,
  ViewPane,
  ViewToggle,
  type View,
} from "@/components/calendar/calendar-views";
import { GridView } from "@/components/calendar/grid-view";
import { MonthView } from "@/components/calendar/month-view";
import { ConflictsBanner } from "@/components/calendar/conflicts-banner";
import { Legend } from "@/components/calendar/legend";
import { buttonClass, Callout, NudgeIcon } from "@/components/ui";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  HomeIcon,
  PlusIcon,
} from "@/components/ui/icons";
import { getBookingsInRange, getConflicts, getProperties } from "@/lib/data";
import {
  addDays,
  formatMonth,
  isMonth,
  monthEnd,
  monthOf,
  monthStart,
  shiftMonth,
  todayAR,
} from "@/lib/dates";

const chip = (active: boolean) =>
  `inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs whitespace-nowrap sm:h-7 font-medium transition-colors duration-150 ease-out ${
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
  // Vista: la de la dirección (?vista=) si viene, si no la última que se eligió.
  const chosen = sp.vista ?? (await cookies()).get(VIEW_COOKIE)?.value;
  const view: View = chosen === "mes" ? "mes" : "grilla";

  // Las tres consultas en paralelo. La vista mensual muestra hasta 6 días antes y después del mes.
  const [allProperties, bookings, conflicts] = await Promise.all([
    getProperties(),
    getBookingsInRange(
      addDays(monthStart(month), -7),
      addDays(monthEnd(month), 7),
    ),
    getConflicts(today),
  ]);
  const properties = sp.propiedad
    ? allProperties.filter((p) => p.id === sp.propiedad)
    : allProperties;

  // La vista no va en los links: se cambia en el navegador y se recuerda con una cookie.
  const href = (
    changes: Partial<{ mes: string; propiedad: string | null }>,
  ) => {
    const params = new URLSearchParams();
    params.set("mes", changes.mes ?? month);
    const prop =
      changes.propiedad === undefined ? sp.propiedad : changes.propiedad;
    if (prop) params.set("propiedad", prop);
    return `/calendario?${params}`;
  };

  const iconBtn =
    "grid size-10 place-items-center rounded-lg sm:size-9 border border-border bg-surface-2 text-muted transition-colors duration-150 hover:border-border-strong hover:bg-surface-3 hover:text-foreground";

  return (
    <CalendarViews initial={view}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="order-first w-full text-[22px] font-semibold tracking-tight sm:order-none sm:w-auto sm:min-w-48 sm:text-2xl">
            {formatMonth(month)}
          </h1>
          <div className="flex items-center gap-1.5 sm:order-first">
            <Link
              href={href({ mes: shiftMonth(month, -1) })}
              className={iconBtn}
              aria-label="Mes anterior"
            >
              <ChevronLeftIcon />
            </Link>
            <Link
              href={href({ mes: monthOf(today) })}
              className={buttonClass("secondary", "h-10 px-3 sm:h-9")}
            >
              Hoy
            </Link>
            <Link
              href={href({ mes: shiftMonth(month, 1) })}
              className={iconBtn}
              aria-label="Mes siguiente"
            >
              <ChevronRightIcon />
            </Link>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-3">
            <ViewToggle />
            {/* En el celular este botón está en la barra de abajo. */}
            <Link
              href="/reservas/nueva"
              className={buttonClass("primary", "max-sm:hidden")}
            >
              <NudgeIcon>
                <PlusIcon />
              </NudgeIcon>
              Nueva reserva
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {allProperties.length > 1 ? (
            <div className="-mx-4 flex w-[calc(100%+2rem)] items-center gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0">
              <span className="mr-1 shrink-0 text-xs font-medium text-subtle">
                Propiedad
              </span>
              <Link
                href={href({ propiedad: null })}
                className={chip(!sp.propiedad)}
              >
                Todas
              </Link>
              {allProperties.map((p) => (
                <Link
                  key={p.id}
                  href={href({ propiedad: p.id })}
                  className={chip(sp.propiedad === p.id)}
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ background: p.color }}
                  />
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
          <Callout
            tone="accent"
            icon={<HomeIcon className="size-4 text-accent" />}
          >
            Todavía no hay propiedades cargadas, por eso el calendario está
            vacío.{" "}
            <Link
              href="/propiedades"
              className="font-medium underline underline-offset-2"
            >
              Agregá la primera propiedad
            </Link>{" "}
            y después tocá un día para cargar una reserva.
          </Callout>
        )}
        {allProperties.length > 0 ? (
          <>
            <ViewPane show="grilla">
              <GridView
                month={month}
                today={today}
                properties={properties}
                bookings={bookings}
              />
              <p className="mt-4 text-xs text-subtle">
                Tocá un día vacío para cargar una reserva, o una reserva para
                verla o editarla.
                <span className="sm:hidden">
                  {" "}
                  Deslizá la grilla hacia los costados para ver todo el mes.
                </span>
              </p>
            </ViewPane>
            <ViewPane show="mes">
              <MonthView
                month={month}
                today={today}
                properties={properties}
                bookings={bookings}
              />
            </ViewPane>
          </>
        ) : (
          <MonthView
            month={month}
            today={today}
            properties={properties}
            bookings={bookings}
          />
        )}
      </div>
    </CalendarViews>
  );
}
