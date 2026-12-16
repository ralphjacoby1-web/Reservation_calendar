import type { Currency } from "@/lib/money";

export type Property = {
  id: string;
  name: string;
  color: string;
  address: string | null;
  active: boolean;
  sort_order: number;
};

export type BookingSource = "manual" | "airbnb" | "booking" | "otro";
export type BookingOrigin = "directa" | "whatsapp" | "inmobiliaria";
export type BookingStatus = "confirmada" | "cancelada" | "conflicto";

export type Booking = {
  id: string;
  property_id: string;
  check_in: string;
  check_out: string;
  source: BookingSource;
  origin: BookingOrigin | null;
  guest_name: string;
  guest_phone: string | null;
  guests_count: number | null;
  currency: Currency | null;
  total_price: number | null;
  deposit: number;
  notes: string | null;
  status: BookingStatus;
};

/** Color de la barra en el calendario. Las manuales usan el color de la propiedad. */
export const SOURCE_COLORS: Record<Exclude<BookingSource, "manual">, string> = {
  airbnb: "#e0457b",
  booking: "#1e40af",
  otro: "#475569",
};

export function bookingColor(b: Pick<Booking, "source">, property: Pick<Property, "color">): string {
  return b.source === "manual" ? property.color : SOURCE_COLORS[b.source];
}

/** Fondo rayado rojo para las reservas en conflicto. */
export const CONFLICT_BACKGROUND =
  "repeating-linear-gradient(135deg, var(--danger) 0 8px, #b91c1c 8px 16px)";

export const ORIGIN_LABELS: Record<BookingOrigin, string> = {
  directa: "Directa",
  whatsapp: "WhatsApp",
  inmobiliaria: "Inmobiliaria",
};

export const SOURCE_LABELS: Record<BookingSource, string> = {
  manual: "Manual",
  airbnb: "Airbnb",
  booking: "Booking",
  otro: "Otro",
};
