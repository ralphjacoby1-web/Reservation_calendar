import { Logo } from "@/components/ui/logo";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* Columna del formulario */}
      <section className="flex min-h-dvh flex-col px-6 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[22rem] animate-fade-in">
            <div className="mb-10 flex flex-col items-center text-center">
              <Logo className="mb-8 h-16 text-[#f5f2ec]" title="Reservas" />
              <h1 className="text-[2rem] font-medium leading-tight tracking-tight">¡Hola de nuevo!</h1>
              <p className="mt-2 text-balance text-sm text-muted">Tus reservas de Airbnb, Booking y manuales, en un solo lugar.</p>
            </div>
            <LoginForm />
          </div>
        </div>
        <footer className="flex justify-center gap-4 pb-6 text-[11px] text-subtle">
          <span>Calendario de reservas</span>
          <span aria-hidden>·</span>
          <span>Alquileres temporarios</span>
        </footer>
      </section>

      {/* Panel ilustrado (solo pantallas grandes) */}
      <aside aria-hidden className="relative hidden overflow-hidden border-l border-border lg:block">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url(/login-art.png)", imageRendering: "pixelated" }}
        />
      </aside>
    </main>
  );
}
