import { CalendarIcon, ChartIcon, HomeIcon, PlusIcon, SyncIcon, UsersIcon } from "@/components/ui/icons";

export type NavItem = { href: string; label: string; icon: typeof CalendarIcon; keywords?: string };

/** Menú lateral, agrupado por uso. Las rutas son las mismas de siempre. */
export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Reservas",
    items: [
      { href: "/calendario", label: "Calendario", icon: CalendarIcon, keywords: "grilla mes ocupacion" },
      { href: "/reservas/nueva", label: "Nueva reserva", icon: PlusIcon, keywords: "crear cargar alta" },
    ],
  },
  {
    label: "Administración",
    items: [
      { href: "/propiedades", label: "Propiedades", icon: HomeIcon, keywords: "departamentos deptos" },
      { href: "/sincronizacion", label: "Airbnb y Booking", icon: SyncIcon, keywords: "ical links sincronizar" },
      { href: "/usuarios", label: "Usuarios", icon: UsersIcon, keywords: "contraseña acceso" },
    ],
  },
  {
    label: "Análisis",
    items: [{ href: "/reportes", label: "Reportes", icon: ChartIcon, keywords: "ocupacion cantidad estadisticas" }],
  },
];

export function isActive(pathname: string, href: string) {
  if (href === "/reservas/nueva") return pathname === href;
  if (href === "/calendario")
    return pathname === href || (pathname.startsWith("/reservas/") && pathname !== "/reservas/nueva");
  return pathname === href || pathname.startsWith(`${href}/`);
}
