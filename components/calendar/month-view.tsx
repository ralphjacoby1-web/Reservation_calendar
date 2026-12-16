import Link from "next/link";
import { glass } from "@/components/ui";
import { PlusIcon } from "@/components/ui/icons";
import { monthOf, weeksOfMonth, WEEKDAYS_SHORT } from "@/lib/dates";
import { bookingColor, CONFLICT_BACKGROUND, SOURCE_LABELS, type Booking, type Property } from "@/lib/types";

/** Vista mensual clásica (lunes a domingo), un color por propiedad. */
export function MonthView({
  month,
  today,
  properties,
  bookings,
}: {
  month: string;
  today: string;
  properties: Property[];
  bookings: Booking[];
}) {
  const weeks = weeksOfMonth(month);
  const byId = new Map(properties.map((p) => [p.id, p]));
  const visible = bookings.filter((b) => byId.has(b.property_id));

  return (
    <div className={`overflow-hidden rounded-2xl ${glass}`}>
      <div className="grid grid-cols-7 border-b border-border bg-surface-2/80 text-center text-[11px] font-semibold tracking-wider text-subtle uppercase">
        {WEEKDAYS_SHORT.map((d) => (
          <div key={d} className="py-2.5">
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
                className={`group/cell min-h-30 border-b border-l border-border/70 p-1.5 first:border-l-0 ${
                  inMonth ? "" : "bg-white/[0.02] text-subtle"
                } ${day === today ? "bg-today/[0.07]" : ""}`}
              >
                <Link
                  href={`/reservas/nueva?desde=${day}`}
                  title="Nueva reserva"
                  className="mb-1 inline-flex h-6 items-center gap-1 rounded-full pr-1.5 text-xs tabular-nums transition-colors duration-150 hover:bg-white/[0.08]"
                >
                  <span
                    className={`grid size-6 place-items-center rounded-full ${
                      day === today ? "bg-today font-semibold text-background" : inMonth ? "font-medium" : ""
                    }`}
                  >
                    {Number(day.slice(8))}
                  </span>
                  <PlusIcon className="size-3 text-subtle opacity-0 transition-opacity duration-150 group-hover/cell:opacity-100" />
                </Link>
                <div className="space-y-0.5">
                  {leaving.map((b) => (
                    <div key={`out-${b.id}`} className="truncate px-1.5 text-[11px] text-subtle">
                      ↑ sale {b.guest_name}
                    </div>
                  ))}
                  {occupied.map((b) => {
                    const p = byId.get(b.property_id)!;
                    return (
                      <Link
                        key={b.id}
                        href={`/reservas/${b.id}`}
                        className="block truncate rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-white shadow-[0_1px_2px_rgb(0_0_0/0.1)] transition-[filter] duration-150 ease-out hover:brightness-110"
                        style={{
                          background: b.status === "conflicto" ? CONFLICT_BACKGROUND : bookingColor(b, p),
                          borderLeft: `3px solid ${p.color}`,
                        }}
                        title={`${p.name}: ${b.guest_name} · ${SOURCE_LABELS[b.source]}${b.status === "conflicto" ? " · CONFLICTO" : ""}`}
                      >
                        {b.status === "conflicto" ? "⚠ " : ""}
                        {b.check_in === day ? "→ " : ""}
                        {b.guest_name} · {p.name}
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
  );
}
