import { Bone } from "@/components/ui/skeleton";

// Se muestra al cambiar de pantalla, mientras llegan los datos.
// Tiene la forma de una pantalla típica (título + tarjeta) para que no quede un
// hueco negro, y aparece con un fundido corto.
export default function Loading() {
  return (
    <div
      className="skeleton-in max-w-4xl space-y-6"
      aria-busy="true"
      aria-label="Cargando"
    >
      <div className="space-y-2">
        <Bone className="h-7 w-52" />
        <Bone className="h-4 w-80 max-w-full" />
      </div>
      <div className="space-y-4 rounded-xl border border-border bg-surface p-5 shadow-soft">
        <Bone className="h-4 w-1/3" />
        <Bone className="h-4 w-2/3" />
        <Bone className="h-4 w-1/2" />
        <Bone className="h-32" />
      </div>
    </div>
  );
}
