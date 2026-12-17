import Link from "next/link";
import { glass, PendingDot } from "@/components/ui";
import { PlusIcon } from "@/components/ui/icons";
import { formatShort, monthEnd, monthOf, monthStart, nights, weeksOfMonth, WEEKDAYS_SHORT } from "@/lib/dates";
import { bookingColor, CONFLICT_BACKGROUND, SOURCE_LABELS, type Booking, type Property } from "@/lib/types";

/** Vista mensual clásica (lunes a domingo), un color por propiedad. */
export function MonthView({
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
  const weeks = weeksOfMonth(month);
  const byId = new Map(properties.map((p) => [p.id, p]));
  const visible = bookings.filter((b) => byId.has(b.property_id));

  const inThisMonth = visible
    .filter((b) => b.check_in < monthEnd(month) && b.check_out > monthStart(month))
    .sort((a, b) => a.check_in.localeCompare(b.check_in));

  return (
    <div className="space-y-4">
      <div className={`overflow-hidden rounded-2xl ${glass}`}>
        <div className="grid grid-cols-7 border-b border-border bg-surface-2/80 text-center text-[11px] font-semibold tracking-wider text-subtle uppercase">
          {WEEKDAYS_SHORT.map((d) => (
            <div key={d} className="py-2 sm:py-2.5">
              {d}
            </div>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0]} className="grid grid-cols-7">
            {week.map((day) => {
              const inMonth = monthOf(day) === month;
              const occupied = visible.filter((b) => b.check_in <= day && day < b.check_out);
              const leaving = visible.filter((b) => b.check_out === day);
              return (
                <div
                  key={day}
                  className={`group/cell min-h-16 min-w-0 border-b border-l border-border/70 p-1 first:border-l-0 sm:min-h-30 sm:p-1.5 ${
                    inMonth ? "" : "bg-white/[0.02] text-subtle"
                  } ${day === today ? "bg-today/[0.07]" : ""}`}
                >
                  <Link
                    href={`/reservas/nueva?desde=${day}`}
                    title="Nueva reserva"
                    className="mb-1 inline-flex h-7 items-center gap-1 rounded-full text-xs sm:h-6 sm:pr-1.5 tabular-nums transition-colors duration-150 hover:bg-white/[0.08]"
                  >
                    <span
                      className={`grid size-7 place-items-center rounded-full sm:size-6 ${
                        day === today ? "bg-today font-semibold text-background" : inMonth ? "font-medium" : ""
                      }`}
                    >
                      {Number(day.slice(8))}
                    </span>
                    <PlusIcon className="hidden size-3 text-subtle opacity-0 sm:block transition-opacity duration-150 group-hover/cell:opacity-100" />
                  </Link>
                  <div className="space-y-1 sm:space-y-0.5">
                    {leaving.map((b) => (
                      <div key={`out-${b.id}`} className="hidden truncate px-1.5 text-[11px] text-subtle sm:block">
                        ↑ sale {b.guest_name}
                      </div>
                    ))}
                    {occupied.map((b) => {
                      const p = byId.get(b.property_id)!;
                      return (
                        <Link
                          key={b.id}
                          href={`/reservas/${b.id}`}
                          className="block h-1.5 truncate rounded-full font-semibold text-white sm:h-auto sm:rounded-md sm:px-1.5 sm:py-0.5 sm:text-[11px] shadow-[0_1px_2px_rgb(0_0_0/0.1)] transition-[filter] duration-150 ease-out hover:brightness-110"
                          style={{
                            background: b.status === "conflicto" ? CONFLICT_BACKGROUND : bookingColor(b, p),
                            borderLeft: `3px solid ${p.color}`,
                          }}
                          title={`${p.name}: ${b.guest_name} · ${SOURCE_LABELS[b.source]}${b.status === "conflicto" ? " · CONFLICTO" : ""}`}
                        >
                          <span className="hidden sm:inline">
                            {isPending.has(b.id) && <PendingDot className="mr-1 align-middle" />}
                            {b.status === "conflicto" ? "⚠ " : ""}
                            {b.check_in === day ? "→ " : ""}
                            {b.guest_name} · {p.name}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Celular: las celdas son chicas, así que abajo va la lista de reservas del mes. */}
      <div className="sm:hidden">
        <p className="mb-2 px-1 text-[11px] font-semibold tracking-wider text-subtle uppercase">
          Reservas del mes · {inThisMonth.length}
        </p>
        {inThisMonth.length === 0 ? (
          <p className={`rounded-2xl px-4 py-6 text-center text-sm text-subtle ${glass}`}>No hay reservas este mes.</p>
        ) : (
          <ul className={`divide-y divide-border/70 overflow-hidden rounded-2xl ${glass}`}>
            {inThisMonth.map((b) => {
              const p = byId.get(b.property_id)!;
              const conflict = b.status === "conflicto";
              const n = nights(b.check_in, b.check_out);
              return (
                <li key={b.id}>
                  <Link
                    href={`/reservas/${b.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors duration-150 active:bg-white/[0.04]"
                  >
                    <span
                      className="h-10 w-1.5 shrink-0 rounded-full"
                      style={{
                        background: conflict ? CONFLICT_BACKGROUND : bookingColor(b, p),
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 truncate text-sm font-semibold">
                        {isPending.has(b.id) && <PendingDot />}
                        {conflict ? "⚠ " : ""}
                        {b.guest_name}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                        <span className="size-2 shrink-0 rounded-full" style={{ background: p.color }} />
                        <span className="truncate">
                          {p.name} · {SOURCE_LABELS[b.source]}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs tabular-nums">
                      <span className="block font-medium text-foreground">
                        {formatShort(b.check_in)} → {formatShort(b.check_out)}
                      </span>
                      <span className="block text-subtle">
                        {n} {n === 1 ? "noche" : "noches"}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
