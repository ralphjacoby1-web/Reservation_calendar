import Link from "next/link";
import { BookingForm } from "@/components/booking-form/booking-form";
import { Card, PageTitle } from "@/components/ui";
import { getProperties } from "@/lib/data";
import { addDays, isIsoDate, monthOf } from "@/lib/dates";

export default async function NewBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ propiedad?: string; desde?: string }>;
}) {
  const sp = await searchParams;
  const properties = await getProperties();
  const checkIn = sp.desde && isIsoDate(sp.desde) ? sp.desde : undefined;

  if (properties.length === 0) {
    return (
      <Card className="max-w-xl text-sm">
        Primero hay que cargar una propiedad.{" "}
        <Link href="/propiedades" className="font-medium underline underline-offset-2">
          Ir a propiedades
        </Link>
      </Card>
    );
  }

  return (
    <div className="max-w-5xl">
      <PageTitle description="Cargá una reserva manual. No se puede superponer con otra de la misma propiedad.">
        Nueva reserva
      </PageTitle>
      <Card>
        <BookingForm
          properties={properties}
          defaults={{
            property_id: properties.some((p) => p.id === sp.propiedad)
              ? sp.propiedad
              : properties.length === 1
                ? properties[0].id
                : undefined,
            check_in: checkIn,
            check_out: checkIn ? addDays(checkIn, 1) : undefined,
          }}
          cancelHref={checkIn ? `/calendario?mes=${monthOf(checkIn)}` : "/calendario"}
        />
      </Card>
    </div>
  );
}
