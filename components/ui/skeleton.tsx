/** Bloque gris que late suavemente mientras se carga algo. */
export function Bone({ className = "" }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-md bg-white/[0.07] ${className}`} />
  );
}
