"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CalendarIcon, SearchIcon, SidebarIcon } from "@/components/ui/icons";
import { CommandPalette } from "./command-palette";
import { isActive, NAV_GROUPS } from "./nav";

const COLLAPSE_KEY = "sidebar-collapsed";

export function AppShell({ email, logout, children }: { email: string; logout: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    // Preferencias del navegador: se leen recién en el cliente.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      return !c;
    });
  };

  const initial = (email[0] ?? "?").toUpperCase();
  const shortcut = isMac ? "⌘K" : "Ctrl K";

  return (
    <div className="flex min-h-screen">
      <aside
        className={`sticky top-0 flex h-screen shrink-0 flex-col border-r border-border/80 bg-sidebar transition-[width] duration-200 ease-out ${
          collapsed ? "w-[68px]" : "w-[240px]"
        }`}
      >
        <div className={`flex h-14 items-center gap-2.5 px-4 ${collapsed ? "justify-center px-0" : ""}`}>
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <CalendarIcon className="size-4" />
          </span>
          {!collapsed && (
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold tracking-tight">Reservas</span>
              <span className="block truncate text-[11px] text-subtle">Alquileres temporarios</span>
            </span>
          )}
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pt-3">
          {NAV_GROUPS.map((g) => (
            <div key={g.label}>
              {collapsed ? (
                <div className="mx-2 mb-2 h-px bg-border" />
              ) : (
                <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider text-subtle uppercase">
                  {g.label}
                </p>
              )}
              <ul className="space-y-0.5">
                {g.items.map((item) => {
                  const active = isActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        aria-current={active ? "page" : undefined}
                        className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150 ease-out ${
                          collapsed ? "justify-center" : ""
                        } ${
                          active
                            ? "bg-surface-3 font-semibold text-foreground shadow-sm ring-1 ring-border/80"
                            : "text-muted hover:bg-white/[0.06] hover:text-foreground"
                        }`}
                      >
                        <Icon className={`size-[18px] shrink-0 ${active ? "text-accent" : ""}`} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-border/80 p-3">
          <div className={`flex items-center gap-2.5 ${collapsed ? "flex-col" : ""}`}>
            <span
              className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/15 text-xs font-semibold text-accent"
              title={email}
            >
              {initial}
            </span>
            {!collapsed && <span className="min-w-0 flex-1 truncate text-xs text-muted">{email}</span>}
            {logout}
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border/70 bg-background/70 px-5 backdrop-blur-md">
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
            title={collapsed ? "Expandir menú" : "Contraer menú"}
            className="grid size-8 place-items-center rounded-lg text-subtle transition-colors duration-150 hover:bg-white/[0.06] hover:text-foreground"
          >
            <SidebarIcon className="size-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex h-9 w-full max-w-sm items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 text-sm text-subtle transition-colors duration-150 hover:border-border-strong hover:bg-surface-3"
          >
            <SearchIcon className="size-4" />
            <span className="flex-1 text-left">Ir a…</span>
            <kbd className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 font-sans text-[11px] font-semibold text-muted">
              {shortcut}
            </kbd>
          </button>
        </header>
        <main className="min-w-0 flex-1 p-6">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
