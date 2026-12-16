// Se muestra al instante al cambiar de pantalla, mientras llegan los datos.
// Next.js la precarga junto con los links, así el clic responde enseguida.
export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Cargando">
      <div className="h-8 w-56 rounded-md bg-border/60" />
      <div className="space-y-3 rounded-lg border border-border bg-surface p-5">
        <div className="h-4 w-1/3 rounded bg-border/60" />
        <div className="h-4 w-2/3 rounded bg-border/60" />
        <div className="h-4 w-1/2 rounded bg-border/60" />
        <div className="h-40 rounded bg-border/40" />
      </div>
    </div>
  );
}
