import { Bone } from "@/components/ui/skeleton";

// Mientras cargan los reportes: título, tarjetas y gráfico.
export default function Loading() {
  return (
    <div
      className="skeleton-in max-w-6xl space-y-4 sm:space-y-6"
      aria-busy="true"
      aria-label="Cargando reportes"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Bone className="h-7 w-36" />
          <Bone className="h-4 w-72 max-w-full" />
        </div>
        <Bone className="h-9 w-36" />
      </div>
      <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="space-y-3 rounded-xl border border-border bg-surface p-5 shadow-soft"
          >
            <Bone className="h-3 w-24" />
            <Bone className="h-8 w-20" />
          </div>
        ))}
      </div>
      <div className="space-y-4 rounded-xl border border-border bg-surface p-5 shadow-soft">
        <Bone className="h-4 w-48" />
        <Bone className="h-56" />
      </div>
    </div>
  );
}
