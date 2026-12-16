import { z } from "zod";
import { isIsoDate } from "@/lib/dates";
import { parseMoney } from "@/lib/money";

const optionalText = z
  .string()
  .trim()
  .transform((s) => (s === "" ? null : s));

const money = (label: string) =>
  z
    .string()
    .transform((s, ctx) => {
      const n = parseMoney(s);
      if (Number.isNaN(n)) {
        ctx.addIssue({ code: "custom", message: `${label}: escribí solo números` });
        return z.NEVER;
      }
      if (n != null && n < 0) {
        ctx.addIssue({ code: "custom", message: `${label} no puede ser negativo` });
        return z.NEVER;
      }
      return n;
    });

const isoDate = (label: string) =>
  z.string().refine(isIsoDate, { message: `${label}: fecha inválida` });

export const bookingSchema = z
  .object({
    property_id: z.string().uuid({ message: "Elegí una propiedad" }),
    check_in: isoDate("Llegada"),
    check_out: isoDate("Salida"),
    guest_name: z.string().trim().min(1, { message: "Falta el nombre del huésped" }),
    guest_phone: optionalText,
    guests_count: z
      .string()
      .trim()
      .transform((s, ctx) => {
        if (s === "") return null;
        const n = Number(s);
        if (!Number.isInteger(n) || n < 1) {
          ctx.addIssue({ code: "custom", message: "Cantidad de personas: número entero mayor a 0" });
          return z.NEVER;
        }
        return n;
      }),
    origin: z.enum(["directa", "whatsapp", "inmobiliaria"], { message: "Elegí el origen" }),
    currency: z.enum(["ARS", "USD"], { message: "Elegí la moneda" }),
    total_price: money("Precio"),
    deposit: money("Seña").transform((n) => n ?? 0),
    notes: optionalText,
  })
  .superRefine((b, ctx) => {
    if (b.check_out <= b.check_in) {
      ctx.addIssue({
        code: "custom",
        path: ["check_out"],
        message: "La salida tiene que ser después de la llegada",
      });
    }
    if (b.total_price != null && b.deposit > b.total_price) {
      ctx.addIssue({ code: "custom", path: ["deposit"], message: "La seña no puede ser mayor al precio" });
    }
  });

export type BookingInput = z.infer<typeof bookingSchema>;

const FIELDS = [
  "property_id", "check_in", "check_out", "guest_name", "guest_phone", "guests_count",
  "origin", "currency", "total_price", "deposit", "notes",
] as const;

export function parseBookingForm(
  formData: FormData,
): { ok: true; data: BookingInput } | { ok: false; errors: string[] } {
  const raw = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")]));
  const result = bookingSchema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, errors: [...new Set(result.error.issues.map((i) => i.message))] };
}
