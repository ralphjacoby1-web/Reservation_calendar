import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-8">
        <h1 className="mb-6 text-xl font-semibold">Calendario de reservas</h1>
        <LoginForm />
      </div>
    </main>
  );
}
