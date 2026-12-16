import { notFound } from "next/navigation";
import { BookingForm } from "@/components/booking-form/booking-form";
import { DeleteBookingButton } from "@/components/booking-form/delete-button";
import { Card, PageTitle } from "@/components/ui";
import { getBooking, getProperties } from "@/lib/data";
import { monthOf } from "@/lib/dates";
import { SOURCE_LABELS } from "@/lib/types";

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [booking, properties] = await Promise.all([getBooking(id), getProperties({ includeInactive: true })]);
  if (!booking) notFound();

  const month = monthOf(booking.check_in);
  const isManual = booking.source === "manual";

  return (
    <div className="max-w-4xl">
      <PageTitle actions={isManual ? <DeleteBookingButton id={booking.id} month={month} label={booking.guest_name} /> : null}>
        Reserva de {booking.guest_name}
      </PageTitle>
      {booking.status === "conflicto" && (
        <div role="alert" className="mb-4 rounded-md border border-danger/40 bg-danger/5 p-3 text-sm text-danger">
          <b>⚠ Conflicto:</b> estas fechas se superponen con otra reserva de la misma propiedad. Pasa cuando
          entra una reserva en {SOURCE_LABELS[booking.source]} antes de que la plataforma se entere de la otra.
          Hay que resolverlo en {SOURCE_LABELS[booking.source]} (cancelar o mover una de las dos). Cuando se
          resuelva, en la siguiente sincronización deja de figurar como conflicto.
        </div>
      )}
      {!isManual && (
        <p className="mb-4 rounded-md border border-border bg-surface p-3 text-sm text-muted">
          Esta reserva viene de {SOURCE_LABELS[booking.source]}. Las fechas se actualizan solas con la
          sincronización y, si se cancela allá, desaparece de acá. Podés completar el nombre real, teléfono,
          precio y notas: la sincronización no los pisa.
        </p>
      )}
      <Card>
        <BookingForm properties={properties} defaults={booking} cancelHref={`/calendario?mes=${month}`} />
      </Card>
    </div>
  );
}
