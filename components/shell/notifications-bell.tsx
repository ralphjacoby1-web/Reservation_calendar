"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BellIcon, XIcon } from "@/components/ui/icons";
import { formatShort } from "@/lib/dates";
import { platformName, platformsText, type Notification } from "@/lib/notifications";

const REFRESH_MS = 5 * 60_000;

function ago(iso: string): string {
  const min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (min < 1) return "recién";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  return h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`;
}

/** Campana con los avisos importantes. Se actualiza sola cada 5 minutos y al abrirla. */
export function NotificationsBell({ initial }: { initial: Notification[] }) {
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Lo que manda el servidor en cada navegación es lo más nuevo.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setItems(initial), [initial]);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/avisos", { cache: "no-store" });
      if (res.ok) setItems(await res.json());
    } catch {
      // sin conexión: quedan los últimos avisos
    }
  }, []);

  useEffect(() => {
    const t = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const count = items.length;
  const close = () => setOpen(false);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) refresh();
        }}
        aria-label={count ? `Avisos: ${count} importantes` : "Avisos"}
        aria-expanded={open}
        className="relative grid size-10 place-items-center rounded-lg text-muted transition-colors duration-150 hover:bg-white/[0.06] hover:text-foreground md:size-9"
      >
        <BellIcon className="size-5 md:size-[18px]" />
        {count > 0 && (
          <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-warning px-1 text-[10px] leading-none font-bold text-black tabular-nums">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Avisos"
          className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+3.75rem)] z-50 max-h-[70dvh] animate-pop-in overflow-hidden rounded-xl border border-border bg-surface shadow-pop md:absolute md:inset-x-auto md:top-11 md:right-0 md:w-[380px]"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-sm font-semibold">Avisos</p>
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar"
              className="grid size-7 place-items-center rounded-md text-subtle hover:bg-white/[0.06] hover:text-foreground"
            >
              <XIcon className="size-4" />
            </button>
          </div>

          {count === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">
              Todo al día. Airbnb y Booking ya tienen todas las reservas.
            </p>
          ) : (
            <ul className="max-h-[calc(70dvh-7rem)] divide-y divide-border overflow-y-auto">
              {items.map((n) => (
                <li key={n.kind === "reserva" ? n.bookingId : `${n.propertyId}-${n.platform}`}>
                  {n.kind === "reserva" ? (
                    <Link
                      href={`/reservas/${n.bookingId}`}
                      onClick={close}
                      className="block border-l-2 border-warning px-4 py-3 transition-colors hover:bg-white/[0.04]"
                    >
                      <span className="text-[11px] font-semibold tracking-wide text-warning uppercase">
                        Importante
                      </span>
                      <span className="mt-0.5 block text-sm font-medium">
                        Todavía no está en {platformsText(n.platforms)}
                      </span>
                      <span className="mt-0.5 block text-[13px] text-muted">
                        {n.guestName} · {n.propertyName} · {formatShort(n.checkIn)} al {formatShort(n.checkOut)}
                      </span>
                      <span className="mt-0.5 block text-xs text-subtle">Último cambio {ago(n.since)}</span>
                    </Link>
                  ) : (
                    <Link
                      href="/sincronizacion"
                      onClick={close}
                      className="block border-l-2 border-warning px-4 py-3 transition-colors hover:bg-white/[0.04]"
                    >
                      <span className="text-[11px] font-semibold tracking-wide text-warning uppercase">
                        Importante
                      </span>
                      <span className="mt-0.5 block text-sm font-medium">
                        {platformName(n.platform)} no está leyendo el calendario de {n.propertyName}
                      </span>
                      <span className="mt-0.5 block text-[13px] text-muted">
                        Falta pegar el link de exportación en {platformName(n.platform)}. Hasta entonces, las
                        reservas cargadas acá no se bloquean allá.
                      </span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}

          {count > 0 && (
            <p className="border-t border-border px-4 py-2.5 text-xs text-subtle">
              Se borran solos cuando la plataforma lee el calendario (suele tardar de 1 a 3 horas). Si es urgente,
              bloqueá las fechas a mano.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
