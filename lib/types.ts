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
