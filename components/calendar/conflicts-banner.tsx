import Link from "next/link";
import { Callout } from "@/components/ui";
import { AlertIcon } from "@/components/ui/icons";
import { formatDate } from "@/lib/dates";
import { SOURCE_LABELS, type Booking, type Property } from "@/lib/types";

/** Aviso rojo arriba del calendario cuando hay reservas superpuestas. */
export function ConflictsBanner({ conflicts, properties }: { conflicts: Booking[]; properties: Property[] }) {
  if (conflicts.length === 0) return null;
  const name = new Map(properties.map((p) => [p.id, p.name]));
  return (
    <div role="alert">
      <Callout tone="danger" icon={<AlertIcon className="size-4" />}>
        <p className="mb-1.5 font-semibold">
          {conflicts.length === 1 ? "Hay 1 reserva superpuesta" : `Hay ${conflicts.length} reservas superpuestas`} con
          otra reserva de la misma propiedad. Revisalas en la plataforma.
        </p>
        <ul className="space-y-0.5">
          {conflicts.map((b) => (
            <li key={b.id}>
              <Link href={`/reservas/${b.id}`} className="underline underline-offset-2 hover:no-underline">
                {name.get(b.property_id) ?? "Propiedad"}: {b.guest_name} ({SOURCE_LABELS[b.source]}) del{" "}
                <span className="tabular-nums">
                  {formatDate(b.check_in)} al {formatDate(b.check_out)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Callout>
    </div>
  );
}
