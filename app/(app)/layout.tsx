import Link from "next/link";
import { logout } from "@/app/login/actions";
import { requireUser } from "@/lib/data";

const LINKS = [
  { href: "/calendario", label: "Calendario" },
  { href: "/reservas/nueva", label: "Nueva reserva" },
  { href: "/propiedades", label: "Propiedades" },
  { href: "/sincronizacion", label: "Airbnb y Booking" },
  { href: "/reportes", label: "Reportes" },
  { href: "/usuarios", label: "Usuarios" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUser();
  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface">
        <nav className="mx-auto flex max-w-[1400px] items-center gap-6 px-6 py-3">
          <span className="font-semibold">Reservas</span>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm text-muted hover:text-foreground">
              {l.label}
            </Link>
          ))}
          <div className="ml-auto flex items-center gap-3 text-sm text-muted">
            <span>{user.email}</span>
            <form action={logout}>
              <button className="hover:text-foreground">Salir</button>
            </form>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-[1400px] px-6 py-6">{children}</main>
    </div>
  );
}
