"use client";

import { useState } from "react";

export type BarSeries = { name: string; values: number[]; color?: string };

/** Tonos de gris para cada serie (monocromo, como el resto de los gráficos). */
export const SERIES_SHADES = ["#f5f5f5", "#8a8a8a", "#4a4a4a", "#c4c4c4", "#6a6a6a"];

/** Barras agrupadas por categoría (ej. meses). Por defecto, valores en porcentaje 0–100. */
export function BarChart({
  categories,
  titles,
  series,
  height = 200,
  unit = "%",
  max = 100,
}: {
  categories: string[];
  titles: string[];
  series: BarSeries[];
  height?: number;
  /** Lo que va después del número en el tooltip ("%" o nada). */
  unit?: "%" | "";
  /** Valor que llega hasta arriba del gráfico. */
  max?: number;
}) {
  const color = (s: BarSeries, si: number) => s.color ?? SERIES_SHADES[si % SERIES_SHADES.length];
  const h = (v: number) => (max > 0 ? Math.min(100, (v / max) * 100) : 0);
  const [hover, setHover] = useState<number | null>(null);

  return (
    <div>
      <div
        className="relative flex items-end gap-1.5"
        style={{ height }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setHover(null);
        }}
      >
        {[0, 50, 100].map((t) => (
          <div
            key={t}
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-white/[0.06]"
            style={{ bottom: `${t}%` }}
          />
        ))}
        {categories.map((c, i) => (
          <div
            key={c + i}
            className={`relative flex h-full flex-1 items-end justify-center gap-[3px] rounded-md transition-colors duration-150 ${
              hover === i ? "bg-white/[0.04]" : ""
            }`}
            onPointerEnter={() => setHover(i)}
            onPointerDown={() => setHover(i)}
          >
            {series.map((s, si) => (
              <div
                key={s.name}
                className="w-full max-w-3 rounded-t-[3px] transition-opacity duration-150"
                style={{
                  height: `${Math.max(h(s.values[i]), s.values[i] > 0 ? 1.5 : 0)}%`,
                  background: color(s, si),
                  opacity: hover == null || hover === i ? 1 : 0.45,
                }}
              />
            ))}
            {hover === i && (
              <div
                className={`pointer-events-none absolute bottom-full z-10 mb-2 rounded-lg border border-border bg-surface-3 px-3 py-2 text-xs whitespace-nowrap shadow-pop ${
                  i > categories.length - 3 ? "right-0" : i < 2 ? "left-0" : "left-1/2 -translate-x-1/2"
                }`}
              >
                <p className="mb-1 font-medium text-muted">{titles[i]}</p>
                {series.map((s, si) => (
                  <p key={s.name} className="flex items-center gap-2">
                    <span className="size-2 rounded-full" style={{ background: color(s, si) }} />
                    <span className="text-muted">{s.name}</span>
                    <span className="ml-auto pl-3 font-semibold tabular-nums">
                      {s.values[i]}
                      {unit}
                    </span>
                  </p>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 text-center text-[11px] text-subtle">
        {categories.map((c, i) => (
          <span key={c + i} className={`flex-1 ${hover === i ? "font-medium text-foreground" : ""}`}>
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}
