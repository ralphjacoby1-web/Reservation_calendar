import Link from "next/link";
import { glass, PendingDot } from "@/components/ui";
import { ScrollToToday } from "./scroll-to-today";
import { daysOfMonth, formatDate, spanInMonth, weekdayMon0, WEEKDAYS_SHORT } from "@/lib/dates";
import { bookingColor, CONFLICT_BACKGROUND, SOURCE_LABELS, type Booking, type Property } from "@/lib/types";

/** Grilla: una fila por propiedad, una columna por día del mes. */
export function GridView({
  month,
  today,
  properties,
  bookings,
  pending = [],
}: {
  month: string;
  today: string;
  properties: Property[];
  bookings: Booking[];
  /** Reservas que Airbnb o Booking todavía no leyeron. */
  pending?: string[];
}) {
  const isPending = new Set(pending);
  const days = daysOfMonth(month);
  // En el celular la columna de propiedades es más angosta y cada día tiene ancho fijo.
  const cols = `var(--name-col) repeat(${days.length}, minmax(var(--day-col), 1fr))`;

  return (
    <div
      id="grid-scroll"
      className={`overflow-x-auto overscroll-x-contain rounded-2xl [--day-col:42px] [--name-col:112px] sm:[--day-col:32px] sm:[--name-col:minmax(150px,200px)] ${glass}`}
    >
      {days.includes(today) && <ScrollToToday containerId="grid-scroll" />}
      <div className="grid w-max min-w-full sm:w-auto sm:min-w-[1100px]" style={{ gridTemplateColumns: cols }}>
        {/* Encabezado */}
        <div
          className="sticky left-0 z-20 flex items-end border-r border-b border-border bg-surface px-3 pb-2 text-[11px] sm:px-4 font-semibold tracking-wider text-subtle uppercase"
          style={{ gridRow: 1, gridColumn: 1 }}
        >
          Propiedad
        </div>
        {days.map((d, i) => {
          const wd = weekdayMon0(d);
          return (
            <div
              key={d}
              data-today={d === today || undefined}
              style={{ gridRow: 1, gridColumn: i + 2 }}
              className={`flex flex-col items-center gap-0.5 border-b border-l border-border/70 py-2 text-center ${
                d === today ? "bg-today/[0.07]" : wd >= 5 ? "bg-weekend" : ""
              }`}
            >
              <span className={`text-[10px] font-medium uppercase ${d === today ? "text-today" : "text-subtle"}`}>
                {WEEKDAYS_SHORT[wd]}
              </span>
              <span
                className={`grid size-6 place-items-center rounded-full text-xs tabular-nums ${
                  d === today
                    ? "bg-today font-semibold text-background"
                    : wd >= 5
                      ? "text-muted"
                      : "font-medium text-foreground"
                }`}
              >
                {Number(d.slice(8))}
              </span>
            </div>
          );
        })}

        {properties.map((p, r) => {
          const row = r + 2;
          const own = bookings.filter((b) => b.property_id === p.id);
          return [
            <div
              key={`${p.id}-name`}
              style={{ gridRow: row, gridColumn: 1 }}
              className="sticky left-0 z-20 flex items-center gap-2 border-r border-b border-border bg-surface px-3 py-3 sm:gap-2.5 sm:px-4"
            >
              <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: p.color }} />
              <span className="min-w-0">
                <span className="line-clamp-2 text-[13px] leading-tight font-semibold sm:block sm:truncate sm:text-sm">
                  {p.name}
                </span>
                {p.address && <span className="hidden truncate text-[11px] text-subtle sm:block">{p.address}</span>}
              </span>
            </div>,
            ...days.map((d, i) => (
              <Link
                key={`${p.id}-${d}`}
                href={`/reservas/nueva?propiedad=${p.id}&desde=${d}`}
                title={`Nueva reserva en ${p.name} desde el ${formatDate(d)}`}
                style={{ gridRow: row, gridColumn: i + 2 }}
                className={`min-h-16 border-b border-l border-border/70 transition-colors duration-150 ease-out hover:bg-accent/10 ${
                  d === today ? "bg-today/[0.07]" : weekdayMon0(d) >= 5 ? "bg-weekend" : ""
                }`}
              />
            )),
            ...own.map((b) => {
              const span = spanInMonth(b.check_in, b.check_out, month);
              if (!span) return null;
              const conflict = b.status === "conflicto";
              return (
                <Link
                  key={b.id}
                  href={`/reservas/${b.id}`}
                  style={{
                    gridRow: row,
                    gridColumn: `${span.start + 2} / ${span.end + 2}`,
                    background: conflict ? CONFLICT_BACKGROUND : bookingColor(b, p),
                  }}
                  title={`${b.guest_name} · ${formatDate(b.check_in)} → ${formatDate(b.check_out)} · ${SOURCE_LABELS[b.source]}${conflict ? " · CONFLICTO" : ""}${isPending.has(b.id) ? " · Todavía no está en Airbnb/Booking" : ""}`}
                  className={`z-10 my-3 flex items-center overflow-hidden px-2.5 text-xs font-semibold whitespace-nowrap text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_1px_2px_rgb(0_0_0/0.12)] ring-1 ring-black/5 transition-[filter,box-shadow,transform] duration-150 ease-out hover:-translate-y-px hover:shadow-md hover:brightness-110 ${
                    span.startsBefore ? "" : "ml-1 rounded-l-lg"
                  } ${span.endsAfter ? "" : "mr-1 rounded-r-lg"}`}
                >
                  {isPending.has(b.id) && <PendingDot className="mr-1.5" />}
                  {conflict ? "⚠ " : ""}
                  {b.guest_name}
                  {b.source !== "manual" && !b.guest_name.startsWith(SOURCE_LABELS[b.source]) && (
                    <span className="ml-1 font-medium opacity-75">({SOURCE_LABELS[b.source]})</span>
                  )}
                </Link>
              );
            }),
          ];
        })}
      </div>
    </div>
  );
}
