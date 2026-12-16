import Link from "next/link";
import { formatDate } from "@/lib/dates";
import { SOURCE_LABELS, type Booking, type Property } from "@/lib/types";

/** Aviso rojo arriba del calendario cuando hay reservas superpuestas. */
export function ConflictsBanner({ conflicts, properties }: { conflicts: Booking[]; properties: Property[] }) {
  if (conflicts.length === 0) return null;
  const name = new Map(properties.map((p) => [p.id, p.name]));
  return (
    <div role="alert" className="mb-4 rounded-lg border border-danger/40 bg-danger/5 p-4 text-sm">
      <p className="mb-2 font-semibold text-danger">
        ⚠ {conflicts.length === 1 ? "Hay 1 reserva superpuesta" : `Hay ${conflicts.length} reservas superpuestas`} con otra
        reserva de la misma propiedad. Revisalas en la plataforma.
      </p>
      <ul className="space-y-1">
        {conflicts.map((b) => (
          <li key={b.id}>
            <Link href={`/reservas/${b.id}`} className="text-danger underline">
              {name.get(b.property_id) ?? "Propiedad"}: {b.guest_name} ({SOURCE_LABELS[b.source]}) del{" "}
              {formatDate(b.check_in)} al {formatDate(b.check_out)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
