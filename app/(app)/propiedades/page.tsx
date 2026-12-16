import { Card, ColorDot, PageTitle, SectionTitle } from "@/components/ui";
import { getProperties, requireUser } from "@/lib/data";
import { DeletePropertyButton } from "./delete-property-button";
import { PropertyForm } from "./property-form";

export default async function PropertiesPage() {
  const { supabase } = await requireUser();
  const [properties, { data: rows }] = await Promise.all([
    getProperties({ includeInactive: true }),
    supabase.from("bookings").select("property_id"),
  ]);
  const counts = new Map<string, number>();
  for (const r of rows ?? []) counts.set(r.property_id, (counts.get(r.property_id) ?? 0) + 1);
  const nextOrder = properties.length ? Math.max(...properties.map((p) => p.sort_order)) + 1 : 0;

  return (
    <div className="max-w-5xl space-y-6">
      <PageTitle description="Los departamentos que aparecen en el calendario.">Propiedades</PageTitle>

      <Card>
        <SectionTitle hint={`${properties.length} ${properties.length === 1 ? "propiedad" : "propiedades"}`}>
          Propiedades cargadas
        </SectionTitle>
        {properties.length === 0 && <p className="text-sm text-muted">Todavía no hay ninguna.</p>}
        <div className="space-y-3">
          {properties.map((p) => {
            const n = counts.get(p.id) ?? 0;
            return (
              <div key={p.id} className="rounded-xl border border-border/80 bg-surface-2/70 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ColorDot color={p.color} className="size-3" />
                    <span className="truncate text-sm font-semibold">{p.name}</span>
                    {!p.active && (
                      <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[11px] font-semibold text-muted">
                        Inactiva
                      </span>
                    )}
                    <span className="text-xs text-subtle tabular-nums">
                      · {n} {n === 1 ? "reserva" : "reservas"}
                    </span>
                  </div>
                  <DeletePropertyButton id={p.id} name={p.name} bookings={n} />
                </div>
                <div className={p.active ? "" : "opacity-70"}>
                  <PropertyForm property={p} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-subtle">
          Una propiedad inactiva no aparece en el calendario, pero se guardan sus reservas. Borrarla elimina también
          todas sus reservas.
        </p>
      </Card>

      <Card>
        <SectionTitle>Agregar propiedad</SectionTitle>
        {/* key: se limpia el formulario después de agregar */}
        <PropertyForm key={properties.length} nextOrder={nextOrder} />
      </Card>
    </div>
  );
}
