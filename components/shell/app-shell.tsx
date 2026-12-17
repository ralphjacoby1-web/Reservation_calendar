"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  CalendarIcon,
  ChartIcon,
  MenuIcon,
  PlusIcon,
  SearchIcon,
  SidebarIcon,
  XIcon,
} from "@/components/ui/icons";
import { CommandPalette } from "./command-palette";
import { NavigationFeedback } from "./navigation-feedback";
import { isActive, NAV_GROUPS } from "./nav";

const COLLAPSE_KEY = "sidebar-collapsed";

export function AppShell({
  email,
  logout,
  children,
}: {
  email: string;
  logout: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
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
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Con el menú del celular abierto, la página de atrás no se desplaza.
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      return !c;
    });
  };

  const shortcut = isMac ? "⌘K" : "Ctrl K";
  const closeDrawer = () => setDrawerOpen(false);

  return (
    <div className="flex min-h-dvh">
      {/* Menú lateral: solo en pantallas grandes. */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border/80 bg-sidebar transition-[width] duration-200 ease-out md:flex ${
          collapsed ? "w-[68px]" : "w-[240px]"
        }`}
      >
        <SidebarContent
          pathname={pathname}
          collapsed={collapsed}
          email={email}
          logout={logout}
        />
      </aside>

      {/* Menú del celular: panel que entra desde la izquierda. */}
      <div
        className={`fixed inset-0 z-50 md:hidden ${drawerOpen ? "" : "pointer-events-none"}`}
        aria-hidden={!drawerOpen}
        inert={!drawerOpen}
      >
        <div
          onClick={closeDrawer}
          className={`absolute inset-0 bg-black/60 transition-opacity duration-200 ease-out ${
            drawerOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Menú"
          className={`absolute inset-y-0 left-0 flex w-[82%] max-w-[300px] flex-col border-r border-border bg-sidebar pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-pop transition-transform duration-250 ease-out ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Cerrar menú"
            className="absolute top-[calc(env(safe-area-inset-top)+0.75rem)] right-3 grid size-9 place-items-center rounded-lg text-subtle transition-colors duration-150 hover:bg-white/[0.06] hover:text-foreground"
          >
            <XIcon className="size-5" />
          </button>
          <SidebarContent
            pathname={pathname}
            collapsed={false}
            email={email}
            logout={logout}
            onNavigate={closeDrawer}
            large
          />
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-md">
          <div className="flex h-14 items-center gap-3 px-4 md:px-5">
            {/* Celular: marca + buscar + menú */}
            <Link
              href="/calendario"
              className="flex min-w-0 items-center gap-2.5 md:hidden"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                <CalendarIcon className="size-4" />
              </span>
              <span className="truncate text-[15px] font-semibold tracking-tight">
                Reservas
              </span>
            </Link>
            <div className="ml-auto flex items-center gap-1 md:hidden">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Buscar pantalla"
                className="grid size-10 place-items-center rounded-lg text-muted transition-colors duration-150 active:bg-white/[0.08]"
              >
                <SearchIcon className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Abrir menú"
                className="grid size-10 place-items-center rounded-lg text-muted transition-colors duration-150 active:bg-white/[0.08]"
              >
                <MenuIcon className="size-5" />
              </button>
            </div>

            {/* Computadora: contraer menú + Ir a… */}
            <button
              type="button"
              onClick={toggle}
              aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
              title={collapsed ? "Expandir menú" : "Contraer menú"}
              className="hidden size-8 place-items-center rounded-lg text-subtle transition-colors duration-150 hover:bg-white/[0.06] hover:text-foreground md:grid"
            >
              <SidebarIcon className="size-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden h-9 w-full max-w-sm items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 text-sm text-subtle transition-colors duration-150 hover:border-border-strong hover:bg-surface-3 md:flex"
            >
              <SearchIcon className="size-4" />
              <span className="flex-1 text-left">Ir a…</span>
              <kbd className="rounded-md border border-border bg-surface-2 px-1.5 py-0.5 font-sans text-[11px] font-semibold text-muted">
                {shortcut}
              </kbd>
            </button>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+6rem)] md:p-6">
          <NavigationFeedback>{children}</NavigationFeedback>
        </main>
      </div>

      <BottomNav pathname={pathname} onMenu={() => setDrawerOpen(true)} />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
    </div>
  );
}

function SidebarContent({
  pathname,
  collapsed,
  email,
  logout,
  onNavigate,
  large = false,
}: {
  pathname: string;
  collapsed: boolean;
  email: string;
  logout: ReactNode;
  onNavigate?: () => void;
  /** Versión del celular: filas más altas para tocar con el dedo. */
  large?: boolean;
}) {
  const initial = (email[0] ?? "?").toUpperCase();
  return (
    <>
      <div
        className={`flex h-14 shrink-0 items-center gap-2.5 px-4 ${collapsed ? "justify-center px-0" : ""}`}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
          <CalendarIcon className="size-4" />
        </span>
        {!collapsed && (
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold tracking-tight">
              Reservas
            </span>
            <span className="block truncate text-[11px] text-subtle">
              Alquileres temporarios
            </span>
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
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 transition-colors duration-150 ease-out ${
                        large ? "h-11 text-[15px]" : "h-9 text-sm"
                      } ${collapsed ? "justify-center" : ""} ${
                        active
                          ? "bg-surface-3 font-semibold text-foreground shadow-sm ring-1 ring-border/80"
                          : "text-muted hover:bg-white/[0.06] hover:text-foreground"
                      }`}
                    >
                      <Icon
                        className={`size-[18px] shrink-0 ${active ? "text-accent" : ""}`}
                      />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border/80 p-3">
        <div
          className={`flex items-center gap-2.5 ${collapsed ? "flex-col" : ""}`}
        >
          <span
            className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/15 text-xs font-semibold text-accent"
            title={email}
          >
            {initial}
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1 truncate text-xs text-muted">
              {email}
            </span>
          )}
          {logout}
        </div>
      </div>
    </>
  );
}

/** Barra inferior del celular con las pantallas que más se usan. */
function BottomNav({
  pathname,
  onMenu,
}: {
  pathname: string;
  onMenu: () => void;
}) {
  const tab = (active: boolean) =>
    `flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-150 ${
      active ? "text-foreground" : "text-subtle active:text-muted"
    }`;
  const calendarActive = isActive(pathname, "/calendario");
  const reportsActive = isActive(pathname, "/reportes");
  const newActive = isActive(pathname, "/reservas/nueva");
  const otherActive = !calendarActive && !reportsActive && !newActive;

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="flex h-16 items-stretch px-2">
        <Link
          href="/calendario"
          className={tab(calendarActive)}
          aria-current={calendarActive ? "page" : undefined}
        >
          <CalendarIcon className="size-[22px]" />
          Calendario
        </Link>
        <Link
          href="/reservas/nueva"
          className="flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium text-foreground"
          aria-current={newActive ? "page" : undefined}
        >
          <span
            className={`grid h-8 w-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform duration-150 active:scale-95 ${
              newActive
                ? "ring-2 ring-white/30 ring-offset-2 ring-offset-sidebar"
                : ""
            }`}
          >
            <PlusIcon className="size-5" />
          </span>
          Nueva
        </Link>
        <Link
          href="/reportes"
          className={tab(reportsActive)}
          aria-current={reportsActive ? "page" : undefined}
        >
          <ChartIcon className="size-[22px]" />
          Reportes
        </Link>
        <button type="button" onClick={onMenu} className={tab(otherActive)}>
          <MenuIcon className="size-[22px]" />
          Más
        </button>
      </div>
    </nav>
  );
}
