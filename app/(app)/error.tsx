"use client";

import { Button, Card } from "@/components/ui";
import { AlertIcon } from "@/components/ui/icons";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Card className="max-w-xl">
      <div className="flex gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-danger/10 text-danger">
          <AlertIcon className="size-5" />
        </span>
        <div>
          <h1 className="mb-1 text-base font-semibold">Algo salió mal</h1>
          <p className="mb-4 text-sm text-muted">
            No se pudo cargar esta pantalla. Probá de nuevo; si sigue pasando, el detalle está en Vercel → Logs
            {error.digest ? ` (código ${error.digest})` : ""}.
          </p>
          <Button onClick={reset}>Reintentar</Button>
        </div>
      </div>
    </Card>
  );
}
