// Ayudas de los gráficos que se usan tanto en el servidor como en el navegador.

/** Tope redondo del eje: 4, 8, 12, 16, 20, 40, 80, 120, …, 400.000, 800.000, … */
export function niceMax(v: number) {
  if (v <= 4) return 4;
  for (let k = 0; ; k++) {
    for (const m of [1, 1.2, 1.6, 2, 4, 8]) {
      const s = m * 10 ** k;
      if (s >= v && s >= 4) return s;
    }
  }
}

/** 1500000 → "1,5 M", 150000 → "150 mil" (para el eje de los montos). */
export function compactNumber(v: number) {
  return new Intl.NumberFormat("es-AR", { notation: "compact", maximumFractionDigits: 1 }).format(v);
}
