/**
 * Monograma "R": letra serif dibujada a mano, con la pierna larga y curva.
 * Usa currentColor, así que toma el color del texto (en el login, `theme.logo`).
 */
export function RMonogram({ className = "", title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 100 120"
      fill="currentColor"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path d="M9 10 L31 10 L31 11.2 Q25.4 11.6 24.8 16 L24.8 104 Q25.4 108.4 31 108.8 L31 110 L9 110 L9 108.8 Q14.6 108.4 15.2 104 L15.2 16 Q14.6 11.6 9 11.2 Z" />
      <path d="M24 10 L54 10 C71 10 80 19.5 80 30.5 C80 43 69 52 52 52.6 C42 52.9 33 51.6 24.8 49.6 L24.8 47.4 C33 49 42 50 51 49.8 C64.5 49.4 72.6 41.5 72.6 30.5 C72.6 20 65.5 12.4 53 12.4 L24 12.4 Z" />
      <path d="M24.8 47.4 C52 49 70 66 78 90 C79.6 95.5 80.4 100.5 80.6 104 Q81 108.4 75 108.8 L75 110 L97 110 L97 108.8 Q91 108.4 89.4 103 C87.6 96 85.6 88 82 79.5 C72 59 54 51 24.8 50.4 Z" />
    </svg>
  );
}
