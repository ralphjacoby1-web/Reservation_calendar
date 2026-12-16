"use client";

import { useActionState, useState } from "react";
import { Button, ErrorList, inputClass, Notice } from "@/components/ui";
import { CheckIcon, CopyIcon, SyncIcon } from "@/components/ui/icons";
import { SOURCE_LABELS } from "@/lib/types";
import { saveSource, syncNow, type SourceFormState, type SyncState } from "./actions";

export function SourceForm({
  propertyId,
  platform,
  url,
  placeholder,
}: {
  propertyId: string;
  platform: "airbnb" | "booking";
  url: string;
  placeholder: string;
}) {
  const [state, action, pending] = useActionState<SourceFormState, FormData>(saveSource, null);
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
          aria-label={`Link iCal de ${SOURCE_LABELS[platform]}`}
          className={`${inputClass} bg-input font-mono text-xs`}
        />
        <Button type="submit" variant="secondary" disabled={pending} className="shrink-0">
          {pending ? "Leyendo…" : "Guardar"}
        </Button>
      </div>
      <ErrorList errors={state?.errors} />
      {state?.message && <Notice>{state.message}</Notice>}
    </form>
  );
}

export function CopyField({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <input readOnly value={value} onFocus={(e) => e.target.select()} className={`${inputClass} font-mono text-xs`} />
      <Button
        type="button"
        variant="secondary"
        className="shrink-0"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <CheckIcon className="size-4 text-success" /> : <CopyIcon className="size-4" />}
        {copied ? "¡Copiado!" : "Copiar"}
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
      <Button type="submit" disabled={pending}>
        <SyncIcon
          className={`size-4 transition-transform duration-300 ease-out ${pending ? "animate-spin" : "group-hover:rotate-90"}`}
        />
        {pending ? "Sincronizando…" : "Sincronizar ahora"}
      </Button>
      {summary}
    </form>
  );
}
