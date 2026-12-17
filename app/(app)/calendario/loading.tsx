import { Bone } from "@/components/ui/skeleton";

// Mientras carga el calendario: la misma forma que la pantalla (botones + grilla).
export default function Loading() {
  return (
    <div
      className="skeleton-in space-y-4"
      aria-busy="true"
      aria-label="Cargando calendario"
    >
      <div className="flex flex-wrap items-center gap-3">
        <Bone className="h-9 w-32" />
        <Bone className="h-8 w-48" />
        <Bone className="ml-auto h-9 w-28 max-sm:hidden" />
        <Bone className="h-9 w-36 max-sm:hidden" />
      </div>
      <div className="flex gap-2">
        <Bone className="h-7 w-16 rounded-full" />
        <Bone className="h-7 w-28 rounded-full" />
        <Bone className="h-7 w-28 rounded-full" />
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-soft">
        <div className="h-10 border-b border-border bg-surface-2" />
        <div className="grid grid-cols-7">
          {Array.from({ length: 35 }, (_, i) => (
            <div
              key={i}
              className="h-20 border-r border-b border-border/60 p-2 sm:h-24"
            >
              <Bone className="h-3 w-5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
