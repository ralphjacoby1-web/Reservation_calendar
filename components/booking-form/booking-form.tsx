"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { saveBooking, type FormState } from "@/app/(app)/reservas/actions";
import { Button, buttonClass, ErrorList, Field, inputClass } from "@/components/ui";
import { CheckIcon } from "@/components/ui/icons";
import { isIsoDate, nights } from "@/lib/dates";
import { balance, formatMoney, parseMoney, type Currency } from "@/lib/money";
import type { Booking, Property } from "@/lib/types";

type Defaults = Partial<Booking>;

export function BookingForm({
  properties,
  defaults,
  cancelHref,
}: {
  properties: Property[];
  defaults: Defaults;
  cancelHref: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBooking, null);
  const [checkIn, setCheckIn] = useState(defaults.check_in ?? "");
  const [checkOut, setCheckOut] = useState(defaults.check_out ?? "");
  const [price, setPrice] = useState(defaults.total_price != null ? String(defaults.total_price) : "");
  const [deposit, setDeposit] = useState(defaults.deposit ? String(defaults.deposit) : "");
  const [currency, setCurrency] = useState<Currency>(defaults.currency ?? "ARS");
  // Las importadas de Airbnb/Booking: propiedad, fechas y origen los maneja la plataforma.
  const imported = Boolean(defaults.source && defaults.source !== "manual");

  const n = isIsoDate(checkIn) && isIsoDate(checkOut) && checkOut > checkIn ? nights(checkIn, checkOut) : null;
  const p = parseMoney(price);
  const d = parseMoney(deposit);
  const saldo = p != null && !Number.isNaN(p) && !Number.isNaN(d ?? 0) ? balance(p, d) : null;

  return (
    <form action={action} className="space-y-6 sm:space-y-7">
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}

      <FormSection title="Huésped y estadía" hint="Quién viene, a qué propiedad y en qué fechas.">
        {/* En el celular: propiedad arriba y las dos fechas lado a lado. */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 [&>*:first-child]:col-span-2 md:[&>*:first-child]:col-span-1">
          <Field label="Propiedad">
            {imported && <input type="hidden" name="property_id" value={defaults.property_id} />}
            <select
              name={imported ? undefined : "property_id"}
              defaultValue={defaults.property_id ?? ""}
              required
              disabled={imported}
              className={inputClass}
            >
              <option value="" disabled>
                Elegir…
              </option>
              {properties.map((prop) => (
                <option key={prop.id} value={prop.id}>
                  {prop.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Llegada">
            <input
              type="date"
              name="check_in"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              required
              readOnly={imported}
              className={inputClass}
            />
          </Field>
          <Field
            label="Salida"
            hint={n ? `${n} ${n === 1 ? "noche" : "noches"}` : "El día de salida queda libre para otra reserva"}
          >
            <input
              type="date"
              name="check_out"
              value={checkOut}
              min={checkIn || undefined}
              onChange={(e) => setCheckOut(e.target.value)}
              required
              readOnly={imported}
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field label="Huésped">
            <input name="guest_name" defaultValue={defaults.guest_name ?? ""} required className={inputClass} />
          </Field>
          <Field label="Teléfono">
            <input name="guest_phone" type="tel" defaultValue={defaults.guest_phone ?? ""} className={inputClass} />
          </Field>
          <Field label="Cantidad de personas">
            <input
              name="guests_count"
              type="number"
              min={1}
              defaultValue={defaults.guests_count ?? ""}
              className={inputClass}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Importes y origen" hint="Precio total, seña y cómo llegó la reserva.">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          {imported ? (
            <input type="hidden" name="origin" value="directa" />
          ) : (
            <Field label="Origen">
              <select name="origin" defaultValue={defaults.origin ?? "directa"} className={inputClass}>
                <option value="directa">Directa</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="inmobiliaria">Inmobiliaria</option>
              </select>
            </Field>
          )}
          <Field label="Moneda">
            <select
              name="currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className={inputClass}
            >
              <option value="ARS">Pesos (ARS)</option>
              <option value="USD">Dólares (USD)</option>
            </select>
          </Field>
          <Field label="Precio total">
            <input
              name="total_price"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Ej. 150.000"
              className={inputClass}
            />
          </Field>
          <Field label="Seña" hint={saldo != null ? `Saldo: ${formatMoney(saldo, currency)}` : undefined}>
            <input
              name="deposit"
              inputMode="decimal"
              value={deposit}
              onChange={(e) => setDeposit(e.target.value)}
              placeholder="0"
              className={inputClass}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Notas" hint="Horario de llegada, pedidos especiales, etc.">
        <Field label="Observaciones">
          <textarea name="notes" rows={4} defaultValue={defaults.notes ?? ""} className={inputClass} />
        </Field>
      </FormSection>

      <ErrorList errors={state?.errors} />

      <div className="flex items-center gap-3 border-t border-border pt-5">
        <Button type="submit" disabled={pending} className="h-11 flex-1 px-5 sm:h-10 sm:flex-none">
          {!pending && (
            <CheckIcon className="size-4 transition-transform duration-200 ease-out group-hover:scale-110" />
          )}
          {pending ? "Guardando…" : defaults.id ? "Guardar cambios" : "Crear reserva"}
        </Button>
        <Link href={cancelHref} className={buttonClass("ghost", "h-11 sm:h-10")}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}

function FormSection({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-x-8 gap-y-4 lg:grid-cols-[200px_1fr]">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {hint && <p className="mt-0.5 text-xs text-subtle">{hint}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}
