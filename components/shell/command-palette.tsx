"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRightIcon, CalendarIcon, SearchIcon } from "@/components/ui/icons";
import { NAV_GROUPS, type NavItem } from "./nav";

type Command = NavItem & { group: string };

/** Accesos rápidos extra (solo navegación). */
const EXTRA: Command[] = [
  {
    group: "Calendario",
    href: "/calendario?vista=mes",
    label: "Ver calendario mensual",
    icon: CalendarIcon,
    keywords: "mes vista",
  },
  {
    group: "Calendario",
    href: "/calendario",
    label: "Ver grilla del mes actual",
    icon: CalendarIcon,
    keywords: "hoy grilla",
  },
];

const COMMANDS: Command[] = [...NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ ...i, group: "Ir a" }))), ...EXTRA];

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <Palette onClose={onClose} />;
}

function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return COMMANDS;
    return COMMANDS.filter((c) => norm(`${c.label} ${c.keywords ?? ""}`).includes(q));
  }, [query]);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const go = (c: Command) => {
    onClose();
    router.push(c.href);
  };

  const active = Math.min(index, Math.max(results.length - 1, 0));

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/25 px-4 pt-[14vh] backdrop-blur-[2px] animate-fade-in"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Búsqueda rápida"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-white/95 shadow-pop backdrop-blur-xl animate-pop-in"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4">
          <SearchIcon className="size-4 text-subtle" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIndex((i) => Math.min(i + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter" && results[active]) {
                e.preventDefault();
                go(results[active]);
              }
            }}
            placeholder="¿A dónde querés ir?"
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-subtle"
          />
          <kbd className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 text-[11px] font-semibold text-muted">
            Esc
          </kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-2" role="listbox">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-subtle">Sin resultados.</li>}
          {results.map((c, i) => {
            const header = i === 0 || results[i - 1].group !== c.group ? c.group : null;
            const Icon = c.icon;
            return (
              <li key={`${c.group}-${c.href}-${c.label}`}>
                {header && (
                  <p className="px-2.5 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-subtle uppercase">
                    {header}
                  </p>
                )}
                <button
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setIndex(i)}
                  onClick={() => go(c)}
                  className={`group flex h-10 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm transition-colors duration-100 ${
                    i === active ? "bg-black/[0.05] text-foreground" : "text-muted"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="flex-1">{c.label}</span>
                  {i === active && <ArrowRightIcon className="size-3.5 text-subtle" />}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-4 border-t border-border bg-surface-2/80 px-4 py-2 text-[11px] text-subtle">
          <span>
            <kbd className="font-semibold">↑↓</kbd> moverse
          </span>
          <span>
            <kbd className="font-semibold">Enter</kbd> abrir
          </span>
        </div>
      </div>
    </div>
  );
}
