"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Respuesta visual al cambiar de pantalla, de mes o de año.
 *
 * Mientras el servidor arma la pantalla nueva:
 *  - aparece una barrita blanca arriba de todo, que avanza;
 *  - si es la misma pantalla (otro mes, otro año, otra propiedad), el contenido
 *    actual queda a la vista pero apagado, en vez de desaparecer.
 * Cuando llega la pantalla nueva, entra con un fundido suave.
 *
 * Funciona escuchando los clics en cualquier link interno, así no hay que
 * cambiar cada link de la app.
 */

// Parámetros que no cambian los datos (los resuelve la pantalla en el navegador).
const CLIENT_ONLY_PARAMS = ["vista"];

function contentKey(pathname: string, search: URLSearchParams) {
  const s = new URLSearchParams(search);
  for (const p of CLIENT_ONLY_PARAMS) s.delete(p);
  s.sort();
  return `${pathname}?${s}`;
}

export function NavigationFeedback({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const key = contentKey(pathname, searchParams);
  // Adónde se está yendo (null = no se está cargando nada).
  const [target, setTarget] = useState<{
    key: string;
    samePage: boolean;
  } | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const lastKey = useRef(key);

  // Detecta el clic en un link interno que lleva a otra dirección.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (
        !a ||
        !a.href ||
        (a.target && a.target !== "_self") ||
        a.hasAttribute("download")
      )
        return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      const next = contentKey(url.pathname, url.searchParams);
      const current = contentKey(
        location.pathname,
        new URLSearchParams(location.search),
      );
      if (next === current) return;
      setTarget({ key: next, samePage: url.pathname === location.pathname });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Llegó la pantalla nueva: se termina la carga y el contenido entra con un fundido.
  useEffect(() => {
    if (key === lastKey.current) return;
    lastKey.current = key;
    setTarget(null);
    const el = contentRef.current;
    if (el && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.animate(
        [
          { opacity: 0, transform: "translateY(4px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" },
      );
    }
  }, [key]);

  // Por si la navegación no termina nunca (sin conexión, error): no dejar la barra colgada.
  useEffect(() => {
    if (!target) return;
    const t = setTimeout(() => setTarget(null), 15000);
    return () => clearTimeout(t);
  }, [target]);

  const loading = target !== null;
  const dim = loading && target.samePage;

  return (
    <>
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 transition-opacity duration-300 ${
          loading ? "opacity-100" : "opacity-0"
        }`}
      >
        {loading && (
          <div className="nav-progress h-full origin-left bg-foreground shadow-[0_0_8px_rgb(255_255_255/0.5)]" />
        )}
      </div>
      <div
        ref={contentRef}
        aria-busy={loading || undefined}
        className={`transition-opacity duration-200 ease-out ${dim ? "opacity-45 delay-100" : "opacity-100"}`}
      >
        {children}
      </div>
    </>
  );
}
