import { Card, PageTitle } from "@/components/ui";
import { getProperties } from "@/lib/data";
import { PropertyForm } from "./property-form";

export default async function PropertiesPage() {
  const properties = await getProperties({ includeInactive: true });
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
          <div key={p.id} className={p.active ? "" : "opacity-60"}>
            <PropertyForm property={p} />
          </div>
        ))}
        <p className="text-xs text-muted">
          Una propiedad inactiva no aparece en el calendario, pero se guardan sus reservas.
        </p>
      </Card>
    </div>
  );
}
