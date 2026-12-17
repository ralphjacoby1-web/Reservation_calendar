"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type View = "grilla" | "mes";
export const VIEW_COOKIE = "vista-calendario";

const ViewContext = createContext<{
  view: View;
  setView: (v: View) => void;
} | null>(null);

/**
 * Cambio Grilla ↔ Mes al instante, sin volver a pedir datos: las dos vistas usan
 * las mismas reservas, así que el servidor manda las dos y acá se muestra una.
 * La elección queda guardada (cookie) para el próximo mes y la próxima visita.
 */
export function CalendarViews({
  initial,
  children,
}: {
  initial: View;
  children: ReactNode;
}) {
  const [view, setViewState] = useState<View>(initial);
  // Si se llega con otra vista pedida en la dirección (ej. desde "Ir a…"), se respeta.
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setViewState(initial);
  }
  const setView = (v: View) => {
    setViewState(v);
    document.cookie = `${VIEW_COOKIE}=${v}; path=/; max-age=31536000; samesite=lax`;
    // Saca ?vista= de la dirección: ahora manda la cookie.
    const url = new URL(location.href);
    if (url.searchParams.has("vista")) {
      url.searchParams.delete("vista");
      history.replaceState(history.state, "", url);
    }
  };
  return (
    <ViewContext.Provider value={{ view, setView }}>
      {children}
    </ViewContext.Provider>
  );
}

function useView() {
  const ctx = useContext(ViewContext);
  if (!ctx) throw new Error("Falta <CalendarViews>");
  return ctx;
}

const seg = (active: boolean) =>
  `inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-sm sm:h-8 sm:px-3 transition-colors duration-150 ease-out ${
    active
      ? "bg-surface-3 font-medium text-foreground shadow-sm ring-1 ring-border/80"
      : "text-muted hover:text-foreground"
  }`;

export function ViewToggle() {
  const { view, setView } = useView();
  return (
    <div
      className="flex gap-0.5 rounded-lg bg-white/[0.06] p-0.5"
      role="tablist"
      aria-label="Vista"
    >
      {(["grilla", "mes"] as const).map((v) => (
        <button
          key={v}
          type="button"
          role="tab"
          aria-selected={view === v}
          onClick={() => setView(v)}
          className={seg(view === v)}
        >
          {v === "grilla" ? "Grilla" : "Mes"}
        </button>
      ))}
    </div>
  );
}

/** Muestra solo la vista elegida, con un fundido al cambiar. */
export function ViewPane({
  show,
  children,
}: {
  show: View;
  children: ReactNode;
}) {
  const { view } = useView();
  if (view !== show) return null;
  return <div className="animate-[fade-in_200ms_ease-out]">{children}</div>;
}
