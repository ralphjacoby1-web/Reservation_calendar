import { headers } from "next/headers";
import { Card, PageTitle } from "@/components/ui";
import { getExportTokens, getIcalSources, getProperties, type IcalSource } from "@/lib/data";
import { CopyField, SourceForm, SyncNowButton } from "./forms";

const dateTime = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function Status({ source }: { source?: IcalSource }) {
  if (!source) return <span className="text-xs text-muted">Sin link cargado.</span>;
  const last = source.last_synced_at ? dateTime.format(new Date(source.last_synced_at)) : null;
  return (
    <div className="space-y-1 text-xs">
      {source.last_error && <p className="text-danger">⚠ Último intento falló: {source.last_error}</p>}
      <p className="text-muted">{last ? `Última sincronización buena: ${last}` : "Todavía no se sincronizó bien."}</p>
    </div>
  );
}

export default async function SyncPage() {
  const [properties, sources, tokens, h] = await Promise.all([
    getProperties({ includeInactive: true }),
    getIcalSources(),
    getExportTokens(),
    headers(),
  ]);
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = `${proto}://${host}`;

  return (
    <div className="max-w-5xl space-y-6">
      <PageTitle actions={<SyncNowButton />}>Airbnb y Booking</PageTitle>
      <p className="text-sm text-muted">
        La app lee los calendarios de Airbnb y Booking sola, una vez por hora. Para cada propiedad hay que hacer dos cosas
        una sola vez: <b>1)</b> pegar acá el link de exportación de cada plataforma y <b>2)</b> copiar el link de esta app y
        pegarlo en la plataforma, para que ella se entere de las otras reservas.
      </p>

      {properties.length === 0 && <Card>Primero cargá una propiedad en la pantalla Propiedades.</Card>}

      {properties.map((p) => {
        const airbnb = sources.find((s) => s.property_id === p.id && s.platform === "airbnb");
        const booking = sources.find((s) => s.property_id === p.id && s.platform === "booking");
        const token = tokens.get(p.id);
        return (
          <Card key={p.id} className="space-y-5">
            <h2 className="flex items-center gap-2 text-lg font-medium">
              <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
              {p.name}
              {!p.active && <span className="text-xs font-normal text-muted">(inactiva)</span>}
            </h2>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold">1. Links de las plataformas (se pegan acá)</h3>
              <div className="space-y-1">
                <p className="text-sm font-medium">Airbnb</p>
                <SourceForm
                  propertyId={p.id}
                  platform="airbnb"
                  url={airbnb?.url ?? ""}
                  placeholder="https://www.airbnb.com/calendar/ical/....ics?s=..."
                />
                <Status source={airbnb} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium">Booking</p>
                <SourceForm
                  propertyId={p.id}
                  platform="booking"
                  url={booking?.url ?? ""}
                  placeholder="https://ical.booking.com/v1/export?t=..."
                />
                <Status source={booking} />
              </div>
            </section>

            {token && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">2. Links de esta app (se pegan en cada plataforma)</h3>
                <div className="space-y-1">
                  <p className="text-sm">
                    Para <b>Airbnb</b> (Calendario → Disponibilidad → Conectar otro calendario):
                  </p>
                  <CopyField value={`${base}/api/ical/${token}/airbnb.ics`} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm">
                    Para <b>Booking</b> (Tarifas y disponibilidad → Sincronizar calendarios → Importar):
                  </p>
                  <CopyField value={`${base}/api/ical/${token}/booking.ics`} />
                </div>
                <p className="text-xs text-muted">
                  Cada link lleva las reservas manuales y las de la otra plataforma, solo con las fechas (sin nombres ni
                  teléfonos). Airbnb y Booking los releen cada tanto: puede tardar desde 30 minutos hasta unas horas.
                </p>
              </section>
            )}
          </Card>
        );
      })}
    </div>
  );
}
