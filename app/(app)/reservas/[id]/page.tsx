import { notFound } from "next/navigation";
import { BookingForm } from "@/components/booking-form/booking-form";
import { DeleteBookingButton } from "@/components/booking-form/delete-button";
import { Badge, Callout, Card, PageTitle } from "@/components/ui";
import { AlertIcon, InfoIcon } from "@/components/ui/icons";
import { getBooking, getNotifications, getProperties } from "@/lib/data";
import { formatDate, monthOf, todayAR } from "@/lib/dates";
import { platformsText } from "@/lib/notifications";
import { SOURCE_COLORS, SOURCE_LABELS, type BookingSource } from "@/lib/types";

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [booking, properties, notifications] = await Promise.all([
    getBooking(id),
    getProperties({ includeInactive: true }),
    getNotifications(todayAR()),
  ]);
  if (!booking) notFound();
  const pending = notifications.find((n) => n.kind === "reserva" && n.bookingId === id);

  const month = monthOf(booking.check_in);
  const isManual = booking.source === "manual";

  return (
    <div className="max-w-5xl">
      <PageTitle
        description={
          <span className="inline-flex items-center gap-2">
            <Badge
              className="text-white"
              style={{
                background: isManual ? "#57534e" : SOURCE_COLORS[booking.source as Exclude<BookingSource, "manual">],
              }}
            >
              {SOURCE_LABELS[booking.source]}
            </Badge>
            <span className="tabular-nums">
              {formatDate(booking.check_in)} → {formatDate(booking.check_out)}
            </span>
          </span>
        }
        actions={isManual ? <DeleteBookingButton id={booking.id} month={month} label={booking.guest_name} /> : null}
      >
        Reserva de {booking.guest_name}
      </PageTitle>
      {booking.status === "conflicto" && (
        <div role="alert" className="mb-4">
          <Callout tone="danger" icon={<AlertIcon className="size-4" />}>
            <b>Conflicto:</b> estas fechas se superponen con otra reserva de la misma propiedad. Pasa cuando entra una
            reserva en {SOURCE_LABELS[booking.source]} antes de que la plataforma se entere de la otra. Hay que
            resolverlo en {SOURCE_LABELS[booking.source]} (cancelar o mover una de las dos). Cuando se resuelva, en la
            siguiente sincronización deja de figurar como conflicto.
          </Callout>
        </div>
      )}
      {pending?.kind === "reserva" && (
        <div role="status" className="mb-4">
          <Callout tone="warning" icon={<AlertIcon className="size-4 text-warning" />}>
            <b className="text-warning">Importante:</b> todavía no está bloqueada en {platformsText(pending.platforms, "ni")}.
            La plataforma todavía no leyó el calendario desde que se cargó o se cambió esta reserva (suele tardar de 1 a 3
            horas). Mientras tanto alguien podría reservar esas fechas allá: si es urgente, bloquealas a mano en{" "}
            {platformsText(pending.platforms, "y")}. El aviso se borra solo.
          </Callout>
        </div>
      )}
      {!isManual && (
        <Callout className="mb-4" icon={<InfoIcon className="size-4" />}>
          Esta reserva viene de {SOURCE_LABELS[booking.source]}. Las fechas se actualizan solas con la sincronización y,
          si se cancela allá, desaparece de acá. Podés completar el nombre real, teléfono, precio y notas: la
          sincronización no los pisa.
        </Callout>
      )}
      <Card>
        <BookingForm properties={properties} defaults={booking} cancelHref={`/calendario?mes=${month}`} />
      </Card>
    </div>
  );
}
