"use client";

import { TrashIcon } from "@/components/ui/icons";
import { deleteProperty } from "./actions";

export function DeletePropertyButton({ id, name, bookings }: { id: string; name: string; bookings: number }) {
  const message =
    bookings > 0
      ? `¿Borrar "${name}"? También se van a borrar sus ${bookings} reserva${bookings === 1 ? "" : "s"}. No se puede deshacer.\n\nSi solo querés ocultarla del calendario, destildá "Activa" en lugar de borrarla.`
      : `¿Borrar "${name}"? No se puede deshacer.`;
  return (
    <form
      action={deleteProperty}
      onSubmit={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-danger transition-colors duration-150 hover:bg-danger/[0.07]">
        <TrashIcon className="size-3.5" />
        Borrar
      </button>
    </form>
  );
}
