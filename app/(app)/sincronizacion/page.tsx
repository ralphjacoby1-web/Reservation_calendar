import { headers } from "next/headers";
import { Badge, Card, ColorDot, Disclosure, PageTitle } from "@/components/ui";
import { AlertIcon, CheckIcon, LinkIcon } from "@/components/ui/icons";
import { getExportTokens, getIcalSources, getProperties, type IcalSource } from "@/lib/data";
import { SOURCE_COLORS } from "@/lib/types";
import { CopyField, SourceForm, SyncNowButton } from "./forms";

const dateTime = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function StatusPill({ source }: { source?: IcalSource }) {
  if (!source) return <Badge className="bg-white/[0.08] text-muted">Sin link</Badge>;
  if (source.last_error)
    return (
      <Badge className="bg-danger/10 text-danger">
        <AlertIcon className="size-3" />
        Con error
      </Badge>
    );
  if (source.last_synced_at)
    return (
      <Badge className="bg-success/10 text-success">
        <CheckIcon className="size-3" />
        Sincronizado
      </Badge>
    );
  return <Badge className="bg-accent/10 text-accent">Pendiente</Badge>;
}

function Status({ source }: { source?: IcalSource }) {
  if (!source) return <span className="text-xs text-subtle">Sin link cargado.</span>;
  const last = source.last_synced_at ? dateTime.format(new Date(source.last_synced_at)) : null;
  return (
    <div className="space-y-1 text-xs">
      {source.last_error && <p className="text-danger">⚠ Último intento falló: {source.last_error}</p>}
      <p className="text-subtle tabular-nums">
        {last ? `Última sincronización buena: ${last}` : "Todavía no se sincronizó bien."}
      </p>
    </div>
  );
}

const CHANNELS = [
  {
    platform: "airbnb" as const,
    label: "Airbnb",
    placeholder: "https://www.airbnb.com/calendar/ical/....ics?s=...",
    where: "Calendario → Disponibilidad → Conectar otro calendario",
  },
  {
    platform: "booking" as const,
    label: "Booking",
    placeholder: "https://ical.booking.com/v1/export?t=...",
    where: "Tarifas y disponibilidad → Sincronizar calendarios → Importar",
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
    <div className="max-w-6xl space-y-6">
      <PageTitle
        actions={<SyncNowButton />}
        description={
          <>
            La app lee los calendarios de Airbnb y Booking sola, una vez por hora. Para cada propiedad hay que hacer dos
            cosas una sola vez: <b className="font-semibold text-foreground">1)</b> pegar acá el link de exportación de
            cada plataforma y <b className="font-semibold text-foreground">2)</b> copiar el link de esta app y pegarlo
            en la plataforma, para que ella se entere de las otras reservas.
          </>
        }
      >
        Airbnb y Booking
      </PageTitle>

      {properties.length === 0 && (
        <Card className="text-sm">Primero cargá una propiedad en la pantalla Propiedades.</Card>
      )}

      {properties.map((p) => {
        const token = tokens.get(p.id);
        return (
          <Card key={p.id}>
            <h2 className="mb-4 flex items-center gap-2.5 text-base font-semibold tracking-tight">
              <ColorDot color={p.color} className="size-3" />
              {p.name}
              {!p.active && <span className="text-xs font-normal text-subtle">(inactiva)</span>}
            </h2>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {CHANNELS.map((c) => {
                const source = sources.find((s) => s.property_id === p.id && s.platform === c.platform);
                return (
                  <section
                    key={c.platform}
                    className="space-y-4 rounded-xl border border-border/80 bg-surface-2/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <span
                          className="grid size-6 place-items-center rounded-md text-[11px] font-bold text-white"
                          style={{ background: SOURCE_COLORS[c.platform] }}
                        >
                          {c.label[0]}
                        </span>
                        <span className="text-sm font-semibold">{c.label}</span>
                      </span>
                      <StatusPill source={source} />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted">1. Link de {c.label} (se pega acá)</p>
                      <SourceForm
                        propertyId={p.id}
                        platform={c.platform}
                        url={source?.url ?? ""}
                        placeholder={c.placeholder}
                      />
                      <Status source={source} />
                    </div>

                    {token && (
                      <Disclosure
                        defaultOpen={!source}
                        className="bg-surface-2"
                        title={
                          <span className="flex items-center gap-2">
                            <LinkIcon className="size-4 text-subtle" />
                            2. Link de esta app para pegar en {c.label}
                          </span>
                        }
                      >
                        <p className="mb-2 text-xs text-muted">
                          En {c.label}: <span className="font-medium text-foreground">{c.where}</span>
                        </p>
                        <CopyField value={`${base}/api/ical/${token}/${c.platform}.ics`} />
                      </Disclosure>
                    )}
                  </section>
                );
              })}
            </div>

            {token && (
              <p className="mt-4 text-xs text-subtle">
                Cada link de esta app lleva las reservas manuales y las de la otra plataforma, solo con las fechas (sin
                nombres ni teléfonos). Airbnb y Booking los releen cada tanto: puede tardar desde 30 minutos hasta unas
                horas.
              </p>
            )}
          </Card>
        );
      })}
    </div>
  );
}
