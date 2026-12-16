import { CONFLICT_BACKGROUND, SOURCE_COLORS } from "@/lib/types";

/** Referencia de colores del calendario. */
export function Legend() {
  const item = (label: string, background: string) => (
    <span className="flex items-center gap-1.5">
      <span className="inline-block h-2.5 w-4 rounded-[4px]" style={{ background }} />
      {label}
    </span>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
      {item("Manual (color de la propiedad)", "linear-gradient(90deg, #2563eb, #16a34a, #ea580c)")}
      {item("Airbnb", SOURCE_COLORS.airbnb)}
      {item("Booking", SOURCE_COLORS.booking)}
      {item("Conflicto", CONFLICT_BACKGROUND)}
    </div>
  );
}
