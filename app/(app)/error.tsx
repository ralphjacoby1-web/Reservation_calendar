"use client";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="max-w-xl rounded-lg border border-danger/30 bg-surface p-6">
      <h1 className="mb-2 text-lg font-semibold">Algo salió mal</h1>
      <p className="mb-4 text-sm text-muted">
        No se pudo cargar esta pantalla. Probá de nuevo; si sigue pasando, el detalle está en Vercel → Logs
        {error.digest ? ` (código ${error.digest})` : ""}.
      </p>
      <button onClick={reset} className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">
        Reintentar
      </button>
    </div>
  );
}
