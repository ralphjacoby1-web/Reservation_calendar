"use client";

import { deleteBooking } from "@/app/(app)/reservas/actions";
import { Button } from "@/components/ui";

export function DeleteBookingButton({ id, month, label }: { id: string; month: string; label: string }) {
  return (
    <form
      action={deleteBooking}
      onSubmit={(e) => {
        if (!window.confirm(`¿Borrar la reserva de ${label}? No se puede deshacer.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="mes" value={month} />
      <Button type="submit" variant="danger">
        Borrar reserva
      </Button>
    </form>
  );
}
