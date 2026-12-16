import Link from "next/link";
import { daysOfMonth, formatDate, spanInMonth, weekdayMon0, WEEKDAYS_SHORT } from "@/lib/dates";
import { bookingColor, CONFLICT_BACKGROUND, SOURCE_LABELS, type Booking, type Property } from "@/lib/types";

/** Grilla: una fila por propiedad, una columna por día del mes. */
export function GridView({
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
  const days = daysOfMonth(month);
  const cols = `minmax(140px, 180px) repeat(${days.length}, minmax(30px, 1fr))`;

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <div className="grid min-w-[1100px]" style={{ gridTemplateColumns: cols }}>
        {/* Encabezado */}
        <div className="sticky left-0 z-20 border-b border-border bg-surface" style={{ gridRow: 1, gridColumn: 1 }} />
        {days.map((d, i) => {
          const wd = weekdayMon0(d);
          return (
            <div
              key={d}
              style={{ gridRow: 1, gridColumn: i + 2 }}
              className={`border-b border-l border-border py-1 text-center text-xs ${
                d === today ? "bg-today font-semibold" : wd >= 5 ? "bg-weekend" : ""
              }`}
            >
              <div className="text-muted">{WEEKDAYS_SHORT[wd]}</div>
              <div>{Number(d.slice(8))}</div>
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
              className="sticky left-0 z-20 flex items-center gap-2 border-b border-border bg-surface px-3 py-3 text-sm font-medium"
            >
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: p.color }} />
              <span className="truncate">{p.name}</span>
            </div>,
            ...days.map((d, i) => (
              <Link
                key={`${p.id}-${d}`}
                href={`/reservas/nueva?propiedad=${p.id}&desde=${d}`}
                title={`Nueva reserva en ${p.name} desde el ${formatDate(d)}`}
                style={{ gridRow: row, gridColumn: i + 2 }}
                className={`min-h-12 border-b border-l border-border hover:bg-primary/10 ${
                  d === today ? "bg-today/60" : weekdayMon0(d) >= 5 ? "bg-weekend" : ""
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
                  title={`${b.guest_name} · ${formatDate(b.check_in)} → ${formatDate(b.check_out)} · ${SOURCE_LABELS[b.source]}${conflict ? " · CONFLICTO" : ""}`}
                  className={`z-10 my-2 flex items-center overflow-hidden px-2 text-xs font-medium whitespace-nowrap text-white shadow-sm hover:brightness-110 ${
                    span.startsBefore ? "" : "ml-0.5 rounded-l-md"
                  } ${span.endsAfter ? "" : "mr-0.5 rounded-r-md"}`}
                >
                  {conflict ? "⚠ " : ""}
                  {b.guest_name}
                  {b.source !== "manual" && !b.guest_name.startsWith(SOURCE_LABELS[b.source]) && (
                    <span className="ml-1 opacity-75">({SOURCE_LABELS[b.source]})</span>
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
