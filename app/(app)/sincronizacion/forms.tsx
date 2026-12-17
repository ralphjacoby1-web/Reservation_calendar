"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AirbnbLogo, BookingLogo } from "@/components/ui/brand-logos";
import { Button, ErrorList, inputClass, Notice } from "@/components/ui";
import { CheckIcon, CopyIcon, SyncIcon, XIcon } from "@/components/ui/icons";
import { saveSource, syncNow, type SourceFormState, type SyncState } from "./actions";

type Platform = "airbnb" | "booking";

/** Una plataforma de una propiedad: estado, link (oculto si ya anda) y ayuda para el link de vuelta. */
export function ChannelRow({
  propertyId,
  platform,
  label,
  placeholder,
  exportFrom,
  importTo,
  url,
  error,
  lastSync,
  exportUrl,
}: {
  propertyId: string;
  platform: Platform;
  label: string;
  placeholder: string;
  exportFrom: string[];
  importTo: string[];
  url: string;
  error: string | null;
  lastSync: string | null;
  exportUrl: string | null;
}) {
  const healthy = Boolean(url && lastSync && !error);
  const [editing, setEditing] = useState(false);
  const showForm = editing || !healthy;
  const Logo = platform === "airbnb" ? AirbnbLogo : BookingLogo;

  let status: React.ReactNode;
  if (!url) status = <span className="text-subtle">Falta conectar</span>;
  else if (error) status = <span className="text-danger">No se pudo leer el link</span>;
  else if (lastSync)
    status = (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-muted">
        <span className="size-1.5 rounded-full bg-success" />
        <span className="hidden sm:inline">Conectado ·</span>
        <span className="tabular-nums">{lastSync}</span>
      </span>
    );
  else status = <span className="text-muted">Esperando la primera lectura</span>;

  return (
    <div className="p-4 sm:px-5">
      <div className="flex items-center gap-3">
        <Logo className="size-9" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{label}</p>
          <p className="truncate text-xs">{status}</p>
        </div>
        {exportUrl && <ExportHelp label={label} importTo={importTo} value={exportUrl} />}
        {healthy && !editing && (
          <Button variant="secondary" className="h-8 px-3 text-xs" onClick={() => setEditing(true)}>
            Cambiar<span className="hidden sm:inline"> link</span>
          </Button>
        )}
      </div>

      {showForm && (
        <div className="mt-3 sm:pl-12">
          <SourceForm
            propertyId={propertyId}
            platform={platform}
            label={label}
            url={url}
            placeholder={placeholder}
            onCancel={healthy ? () => setEditing(false) : undefined}
            onSaved={() => setEditing(false)}
          />
          {error && <p className="mt-2 text-xs text-danger">{error}</p>}
          {!url && (
            <p className="mt-2 text-xs text-subtle">
              Lo sacás de {label}: <Path steps={exportFrom} />.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function Path({ steps }: { steps: string[] }) {
  return (
    <span className="text-muted">
      {steps.map((s, i) => (
        <span key={s}>
          {i > 0 && <span className="px-1 text-subtle">›</span>}
          {s}
        </span>
      ))}
    </span>
  );
}

function SourceForm({
  propertyId,
  platform,
  label,
  url,
  placeholder,
  onCancel,
  onSaved,
}: {
  propertyId: string;
  platform: Platform;
  label: string;
  url: string;
  placeholder: string;
  onCancel?: () => void;
  onSaved: () => void;
}) {
  const [state, action, pending] = useActionState<SourceFormState, FormData>(saveSource, null);
  useEffect(() => {
    if (state?.message && state.errors.length === 0) onSaved();
    // Solo reaccionar a un resultado nuevo del guardado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="property_id" value={propertyId} />
      <input type="hidden" name="platform" value={platform} />
      <div className="flex gap-2">
        <input
          name="url"
          type="url"
          defaultValue={url}
          placeholder={placeholder}
          aria-label={`Link de ${label}`}
          autoFocus={Boolean(onCancel)}
          className={`${inputClass} font-mono text-xs`}
        />
        <Button type="submit" variant="secondary" disabled={pending} className="shrink-0">
          {pending ? "Leyendo…" : "Guardar"}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" className="shrink-0 px-2.5" onClick={onCancel} aria-label="Cancelar">
            <XIcon className="size-4" />
          </Button>
        )}
      </div>
      <ErrorList errors={state?.errors} />
    </form>
  );
}

/** Botón chico que abre la ayuda con el link de esta app para pegar en la plataforma. */
function ExportHelp({ label, importTo, value }: { label: string; importTo: string[]; value: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs transition-colors duration-150 hover:bg-white/[0.06] hover:text-foreground ${open ? "bg-white/[0.06] text-foreground" : "text-subtle"}`}
      >
        <span className="grid size-4 place-items-center rounded-full border border-current text-[10px] leading-none font-semibold">
          ?
        </span>
        <span className="hidden sm:inline">Link para {label}</span>
      </button>
      {open && (
        <div className="absolute top-full right-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-border-strong bg-surface-2 p-4 shadow-xl">
          <p className="text-sm font-medium">Avisarle a {label} de las otras reservas</p>
          <p className="mt-1 text-xs text-muted">
            Se hace una sola vez. Copiá este link y pegalo en {label}: <Path steps={importTo} />.
          </p>
          <div className="mt-3">
            <CopyField value={value} />
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-subtle">
            Lleva las reservas manuales y las de la otra plataforma, solo con fechas. {label} lo relee cada tanto (de 30
            minutos a unas horas).
          </p>
        </div>
      )}
    </div>
  );
}

function CopyField({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <input
        readOnly
        value={value}
        onFocus={(e) => e.target.select()}
        className={`${inputClass} h-9 font-mono text-xs`}
      />
      <Button
        type="button"
        variant={copied ? "secondary" : "primary"}
        className="shrink-0 px-3"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <CheckIcon className="size-4 text-success" /> : <CopyIcon className="size-4" />}
        {copied ? "Copiado" : "Copiar"}
      </Button>
    </div>
  );
}

export function SyncNowButton() {
  const [state, action, pending] = useActionState<SyncState, FormData>(syncNow, null);
  let summary: React.ReactNode = null;
  if (state && "error" in state) summary = <ErrorList errors={[state.error]} />;
  else if (state) {
    const failed = state.results.filter((r) => !r.ok).length;
    const added = state.results.reduce((n, r) => n + (r.new ?? 0), 0);
    const removed = state.results.reduce((n, r) => n + (r.removed ?? 0), 0);
    summary =
      state.results.length === 0 ? (
        <p className="text-sm text-muted">Todavía no hay links cargados.</p>
      ) : failed ? (
        <ErrorList
          errors={[`${failed} de ${state.results.length} links fallaron. Mirá el detalle en cada propiedad.`]}
        />
      ) : (
        <Notice>
          Sincronizado. {added} {added === 1 ? "reserva nueva" : "reservas nuevas"}, {removed}{" "}
          {removed === 1 ? "cancelada" : "canceladas"}.
        </Notice>
      );
  }
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <Button type="submit" variant="secondary" disabled={pending}>
        <SyncIcon
          className={`size-4 transition-transform duration-300 ease-out ${pending ? "animate-spin" : "group-hover:rotate-90"}`}
        />
        {pending ? "Sincronizando…" : "Sincronizar ahora"}
      </Button>
      {summary}
    </form>
  );
}
