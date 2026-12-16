import { glass } from "@/components/ui";
import { CalendarIcon } from "@/components/ui/icons";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className={`w-full max-w-sm rounded-2xl p-8 animate-pop-in ${glass}`}>
        <div className="mb-7 flex flex-col items-center text-center">
          <span className="mb-3 grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <CalendarIcon className="size-5" />
          </span>
          <h1 className="text-xl font-semibold tracking-tight">Calendario de reservas</h1>
          <p className="mt-1 text-sm text-muted">Ingresá con tu email y contraseña</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
