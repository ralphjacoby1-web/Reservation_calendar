"use client";

import { useId, useState } from "react";
import { type Currency, formatMoney } from "@/lib/money";
import { compactNumber, niceMax } from "./scale";

export type AreaPoint = { label: string; title: string; value: number };

/** Gráfico de área monocromo con línea vertical y tooltip al pasar el mouse. */
export function AreaChart({
  points,
  seriesLabel,
  height = 240,
  currency,
}: {
  points: AreaPoint[];
  seriesLabel: string;
  height?: number;
  /** Si los valores son plata: el tooltip muestra "$ 150.000" y el eje "150 mil". */
  currency?: Currency;
}) {
  const format = (v: number) => (currency ? formatMoney(v, currency) : String(v));
  const tickFormat = currency ? compactNumber : String;
  const axisWidth = currency ? 52 : 32;
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const W = 1000;
  const H = 100;
  const max = niceMax(Math.max(1, ...points.map((p) => p.value)));
  const n = points.length;
  const x = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => H - (v / max) * H * 0.92;
  const line = smoothPath(points.map((p, i) => [x(i), y(p.value)]));
  const area = `${line} L ${x(n - 1)} ${H} L ${x(0)} ${H} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(max * t));
  const active = hover == null ? null : points[hover];
  // Con mouse se sigue el puntero; en el celular, tocando el gráfico.
  const pick = (el: HTMLElement, clientX: number) => {
    const r = el.getBoundingClientRect();
    const i = Math.round(((clientX - r.left) / r.width) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const pct = (i: number) => (n <= 1 ? 50 : (i / (n - 1)) * 100);

  return (
    <div className="flex gap-3">
      {/* Eje Y */}
      <div
        className="relative shrink-0 text-right text-[11px] text-subtle tabular-nums"
        style={{ height, width: axisWidth }}
      >
        {ticks.map((t) => (
          <span
            key={t}
            className="absolute right-0 -translate-y-1/2"
            style={{ top: `${(1 - (t / max) * 0.92) * 100}%` }}
          >
            {tickFormat(t)}
          </span>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        <div
          className="relative"
          style={{ height }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setHover(null);
          }}
          onPointerDown={(e) => pick(e.currentTarget, e.clientX)}
          onPointerMove={(e) => pick(e.currentTarget, e.clientX)}
        >
          {/* Líneas guía */}
          {ticks.map((t) => (
            <div
              key={t}
              className="absolute inset-x-0 border-t border-dashed border-white/[0.06]"
              style={{ top: `${(1 - (t / max) * 0.92) * 100}%` }}
            />
          ))}
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            <defs>
              <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${id}-fill)`} />
            <path d={line} fill="none" stroke="#e5e5e5" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>

          {active && hover != null && (
            <>
              <div
                className="pointer-events-none absolute inset-y-0 w-px bg-white/50"
                style={{ left: `${pct(hover)}%` }}
              />
              <div
                className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-white"
                style={{
                  left: `${pct(hover)}%`,
                  top: `${(y(active.value) / H) * 100}%`,
                }}
              />
              <div
                className="pointer-events-none absolute top-2 z-10 rounded-lg border border-border bg-surface-3 px-3 py-2 text-xs shadow-pop"
                style={
                  pct(hover) > 70
                    ? { right: `calc(${100 - pct(hover)}% + 10px)` }
                    : { left: `calc(${pct(hover)}% + 10px)` }
                }
              >
                <p className="mb-1 font-medium text-muted">{active.title}</p>
                <p className="flex items-center gap-2 whitespace-nowrap">
                  <span className="size-2 rounded-full bg-white" />
                  <span className="text-muted">{seriesLabel}</span>
                  <span className="font-semibold tabular-nums">{format(active.value)}</span>
                </p>
              </div>
            </>
          )}
        </div>

        {/* Eje X */}
        <div className="relative mt-2 h-6 text-[11px] text-subtle">
          {points.map((p, i) => (
            <span
              key={p.label + i}
              className={`absolute -translate-x-1/2 rounded-full px-2 py-0.5 whitespace-nowrap transition-colors duration-150 ${
                hover === i ? "bg-white font-medium text-background" : ""
              }`}
              style={{ left: `${pct(i)}%` }}
            >
              {p.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Curva suave (Catmull-Rom → Bézier) que no se pasa de los valores. */
function smoothPath(pts: [number, number][]) {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0][0]} ${pts[0][1]}`;
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1] ?? pts[i];
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const [x3, y3] = pts[i + 2] ?? pts[i + 1];
    const t = 0.18;
    const c1y = Math.min(Math.max(y1 + (y2 - y0) * t, Math.min(y1, y2)), Math.max(y1, y2));
    const c2y = Math.min(Math.max(y2 - (y3 - y1) * t, Math.min(y1, y2)), Math.max(y1, y2));
    d += ` C ${x1 + (x2 - x0) * t} ${c1y}, ${x2 - (x3 - x1) * t} ${c2y}, ${x2} ${y2}`;
  }
  return d;
}
