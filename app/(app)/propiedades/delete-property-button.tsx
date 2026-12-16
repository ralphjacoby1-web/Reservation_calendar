"use client";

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
      <button className="text-sm text-danger hover:underline">Borrar</button>
    </form>
  );
}
