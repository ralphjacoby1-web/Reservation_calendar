export const CURRENCIES = ["ARS", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** 150000 → "$ 150.000" (ARS) o "US$ 150.000" (USD). */
export function formatMoney(amount: number | null | undefined, currency: Currency | null | undefined): string {
  if (amount == null) return "—";
  const n = new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return currency === "USD" ? `US$ ${n}` : `$ ${n}`;
}

/** Saldo pendiente = precio − seña (en Fase 3 se restan los pagos). */
export function balance(total: number | null | undefined, deposit: number | null | undefined): number | null {
  if (total == null) return null;
  return Math.round((total - (deposit ?? 0)) * 100) / 100;
}

/**
 * Lee un monto escrito a la argentina: "150.000", "150000", "1.500,50", "1500.5".
 * Devuelve null si está vacío y NaN si no es un número.
 */
export function parseMoney(input: string | null | undefined): number | null {
  const s = (input ?? "").trim().replace(/\s|\$|US\$/g, "");
  if (s === "") return null;
  let normalized: string;
  if (s.includes(",")) {
    // Coma decimal: los puntos son de miles.
    normalized = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    // "150.000" → miles.
    normalized = s.replace(/\./g, "");
  } else {
    normalized = s;
  }
  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN;
}
