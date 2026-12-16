"use client";

import { deleteBooking } from "@/app/(app)/reservas/actions";
import { Button } from "@/components/ui";
import { TrashIcon } from "@/components/ui/icons";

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
      <Button type="submit" variant="secondary" className="text-danger hover:border-danger/40 hover:bg-danger/[0.05]">
        <TrashIcon className="size-4" />
        Borrar reserva
      </Button>
    </form>
  );
}
