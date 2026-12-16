import Link from "next/link";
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
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      <div className="grid grid-cols-7 border-b border-border bg-background text-center text-xs font-medium text-muted">
        {WEEKDAYS_SHORT.map((d) => (
          <div key={d} className="py-2">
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
                className={`min-h-28 border-b border-l border-border p-1 ${inMonth ? "" : "bg-background text-muted"} ${
                  day === today ? "bg-today" : ""
                }`}
              >
                <Link
                  href={`/reservas/nueva?desde=${day}`}
                  title="Nueva reserva"
                  className="mb-1 inline-block rounded px-1 text-xs hover:bg-primary/10"
                >
                  {Number(day.slice(8))}
                </Link>
                <div className="space-y-0.5">
                  {leaving.map((b) => (
                    <div key={`out-${b.id}`} className="truncate px-1 text-[11px] text-muted">
                      ↑ sale {b.guest_name}
                    </div>
                  ))}
                  {occupied.map((b) => {
                    const p = byId.get(b.property_id)!;
                    return (
                      <Link
                        key={b.id}
                        href={`/reservas/${b.id}`}
                        className="block truncate rounded px-1 text-[11px] font-medium text-white hover:brightness-110"
                        style={{
                          background: b.status === "conflicto" ? CONFLICT_BACKGROUND : bookingColor(b, p),
                          borderLeft: `4px solid ${p.color}`,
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
