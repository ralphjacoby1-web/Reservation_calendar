import { headers } from "next/headers";
import { Card, ColorDot, glass, PageTitle } from "@/components/ui";
import { getExportTokens, getIcalSources, getProperties } from "@/lib/data";
import { ChannelRow, SyncNowButton } from "./forms";

const dateTime = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const CHANNELS = [
  {
    platform: "airbnb" as const,
    label: "Airbnb",
    placeholder: "https://www.airbnb.com/calendar/ical/....ics?s=...",
    exportFrom: ["Calendario", "Disponibilidad", "Exportar calendario"],
    importTo: ["Calendario", "Disponibilidad", "Conectar otro calendario"],
  },
  {
    platform: "booking" as const,
    label: "Booking",
    placeholder: "https://ical.booking.com/v1/export?t=...",
    exportFrom: ["Tarifas y disponibilidad", "Sincronizar calendarios", "Exportar"],
    importTo: ["Tarifas y disponibilidad", "Sincronizar calendarios", "Importar"],
  },
];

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
    <div className="max-w-3xl">
      <PageTitle
        actions={<SyncNowButton />}
        description="Las reservas de Airbnb y Booking entran solas al calendario, una vez por hora."
      >
        Airbnb y Booking
      </PageTitle>

      {properties.length === 0 && (
        <Card className="text-sm">Primero cargá una propiedad en la pantalla Propiedades.</Card>
      )}

      <div className="space-y-8">
        {properties.map((p) => {
          const token = tokens.get(p.id);
          return (
            <section key={p.id}>
              <h2 className="mb-2.5 flex items-center gap-2 px-1 text-sm font-medium text-muted">
                <ColorDot color={p.color} className="size-2" />
                {p.name}
                {!p.active && <span className="text-xs font-normal text-subtle">· inactiva</span>}
              </h2>
              <div className={`divide-y divide-border rounded-2xl ${glass}`}>
                {CHANNELS.map((c) => {
                  const source = sources.find((s) => s.property_id === p.id && s.platform === c.platform);
                  return (
                    <ChannelRow
                      key={c.platform}
                      propertyId={p.id}
                      platform={c.platform}
                      label={c.label}
                      placeholder={c.placeholder}
                      exportFrom={c.exportFrom}
                      importTo={c.importTo}
                      url={source?.url ?? ""}
                      error={source?.last_error ?? null}
                      lastSync={source?.last_synced_at ? dateTime.format(new Date(source.last_synced_at)) : null}
                      exportUrl={token ? `${base}/api/ical/${token}/${c.platform}.ics` : null}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
