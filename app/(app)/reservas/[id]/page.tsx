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
      {!isManual && (
        <p className="mb-4 rounded-md border border-border bg-surface p-3 text-sm text-muted">
          Esta reserva viene de {SOURCE_LABELS[booking.source]}. Se actualiza sola con la sincronización.
        </p>
      )}
      <Card>
        <BookingForm properties={properties} defaults={booking} cancelHref={`/calendario?mes=${month}`} />
      </Card>
    </div>
  );
}
