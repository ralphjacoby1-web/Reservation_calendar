"use client";

import { useActionState } from "react";
import { Button, ErrorList, inputClass } from "@/components/ui";
import type { Property } from "@/lib/types";
import { saveProperty, type FormState } from "./actions";

const COLORS = ["#2563eb", "#16a34a", "#ea580c", "#9333ea", "#db2777", "#0891b2", "#ca8a04", "#475569"];

export function PropertyForm({ property, nextOrder }: { property?: Property; nextOrder?: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProperty, null);
  const isNew = !property;

  return (
    <form action={action} className="grid grid-cols-[auto_1fr] items-end gap-3 md:grid-cols-[2fr_2fr_auto_80px_auto_auto]">
      {property && <input type="hidden" name="id" value={property.id} />}
      <label className="col-span-2 block md:col-span-1">
        <span className="mb-1.5 block text-xs font-medium text-muted">Nombre</span>
        <input
          name="name"
          defaultValue={property?.name}
          required
          placeholder="Ej. Depto Centro"
          className={inputClass}
        />
      </label>
      <label className="col-span-2 block md:col-span-1">
        <span className="mb-1.5 block text-xs font-medium text-muted">Dirección</span>
        <input name="address" defaultValue={property?.address ?? ""} className={inputClass} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Color</span>
        <input
          type="color"
          name="color"
          list="property-colors"
          defaultValue={property?.color ?? COLORS[(nextOrder ?? 0) % COLORS.length]}
          className="h-11 w-14 cursor-pointer rounded-lg sm:h-9 border border-border-strong bg-input p-1"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Orden</span>
        <input
          type="number"
          name="sort_order"
          defaultValue={property?.sort_order ?? nextOrder ?? 0}
          className={inputClass}
        />
      </label>
      <label className="col-span-2 flex h-9 cursor-pointer items-center gap-2 text-sm md:col-span-1">
        <input
          type="checkbox"
          name="active"
          defaultChecked={property?.active ?? true}
          className="size-4 accent-zinc-100"
        />
        Activa
      </label>
      <Button
        type="submit"
        variant={isNew ? "primary" : "secondary"}
        disabled={pending}
        className="col-span-2 h-11 md:col-span-1 md:h-9"
      >
        {pending ? "Guardando…" : isNew ? "Agregar" : "Guardar"}
      </Button>
      <datalist id="property-colors">
        {COLORS.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      {state?.errors?.length ? (
        <div className="col-span-2 md:col-span-6">
          <ErrorList errors={state.errors} />
        </div>
      ) : null}
    </form>
  );
}
