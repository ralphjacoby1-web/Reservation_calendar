import { Card, PageTitle } from "@/components/ui";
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
      <PageTitle>Propiedades</PageTitle>
      <Card>
        <h2 className="mb-3 font-medium">Agregar propiedad</h2>
        {/* key: se limpia el formulario después de agregar */}
        <PropertyForm key={properties.length} nextOrder={nextOrder} />
      </Card>
      <Card className="space-y-4">
        <h2 className="font-medium">Propiedades cargadas</h2>
        {properties.length === 0 && <p className="text-sm text-muted">Todavía no hay ninguna.</p>}
        {properties.map((p) => (
          <div key={p.id} className="flex items-end gap-4">
            <div className={`flex-1 ${p.active ? "" : "opacity-60"}`}>
              <PropertyForm property={p} />
            </div>
            <div className="pb-2">
              <DeletePropertyButton id={p.id} name={p.name} bookings={counts.get(p.id) ?? 0} />
            </div>
          </div>
        ))}
        <p className="text-xs text-muted">
          Una propiedad inactiva no aparece en el calendario, pero se guardan sus reservas. Borrarla elimina también todas sus reservas.
        </p>
      </Card>
    </div>
  );
}
