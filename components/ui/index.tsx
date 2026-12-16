import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { AlertIcon, CheckIcon, ChevronRightIcon } from "./icons";

export function PageTitle({
  children,
  actions,
  description,
}: {
  children: ReactNode;
  actions?: ReactNode;
  description?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{children}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-muted">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

/** Superficie principal: blanco translúcido con desenfoque sobre el fondo cálido. */
export const glass = "border border-border/80 bg-white/80 shadow-soft backdrop-blur-md";

export function Card({
  children,
  className = "",
  flush = false,
}: {
  children: ReactNode;
  className?: string;
  /** Sin padding interno (para tablas de borde a borde). */
  flush?: boolean;
}) {
  return <div className={`rounded-2xl ${flush ? "overflow-hidden" : "p-5"} ${glass} ${className}`}>{children}</div>;
}

/** Título de tarjeta o sección. */
export function SectionTitle({
  children,
  hint,
  className = "",
}: {
  children: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mb-4 ${className}`}>
      <h2 className="text-base font-semibold tracking-tight">{children}</h2>
      {hint && <p className="mt-0.5 text-xs text-subtle">{hint}</p>}
    </div>
  );
}

/** Etiqueta de grupo en mayúsculas chicas. */
export function GroupLabel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-[11px] font-semibold tracking-wider text-subtle uppercase ${className}`}>{children}</p>;
}

type Variant = "primary" | "secondary" | "danger" | "ghost";

export const buttonStyles: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover",
  secondary: "border border-border bg-white/80 text-foreground hover:border-border-strong hover:bg-white",
  danger: "bg-danger text-white shadow-sm hover:bg-danger/90",
  ghost: "text-muted hover:bg-black/[0.04] hover:text-foreground",
};

export const buttonBase =
  "group inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50";

export function buttonClass(variant: Variant = "primary", className = "") {
  return `${buttonBase} ${buttonStyles[variant]} ${className}`;
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant };

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return <button className={buttonClass(variant, className)} {...props} />;
}

/** Ícono que se desliza un poco al pasar el mouse por el botón principal. */
export function NudgeIcon({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:rotate-90">
      {children}
    </span>
  );
}

export const inputClass =
  "w-full h-9 rounded-lg border border-[#ddd7ce] bg-white/90 px-3 text-sm text-foreground placeholder:text-subtle/70 transition-[border-color,box-shadow] duration-150 focus:border-zinc-400 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none read-only:bg-surface-2 disabled:bg-surface-2 disabled:text-muted [&:is(textarea)]:h-auto [&:is(textarea)]:py-2";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-subtle tabular-nums">{hint}</span>}
    </label>
  );
}

export function ErrorList({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <div
      role="alert"
      className="flex gap-2.5 rounded-xl border border-danger/25 bg-danger/[0.06] px-3.5 py-2.5 text-sm text-danger"
    >
      <AlertIcon className="mt-0.5 size-4 shrink-0" />
      <div className="space-y-0.5">
        {errors.map((e) => (
          <p key={e}>{e}</p>
        ))}
      </div>
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2.5 rounded-xl border border-success/25 bg-success/[0.07] px-3.5 py-2.5 text-sm text-success">
      <CheckIcon className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

/** Aviso neutro o de alerta dentro de una pantalla. */
export function Callout({
  children,
  tone = "neutral",
  icon,
  className = "",
}: {
  children: ReactNode;
  tone?: "neutral" | "danger" | "accent";
  icon?: ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: "border-border bg-white/60 text-muted",
    danger: "border-danger/30 bg-danger/[0.06] text-danger",
    accent: "border-accent/30 bg-accent/[0.07] text-foreground",
  }[tone];
  return (
    <div className={`flex gap-3 rounded-xl border px-4 py-3 text-sm backdrop-blur-sm ${tones} ${className}`}>
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Sección plegable (acordeón) para contenido secundario. */
export function Disclosure({
  title,
  children,
  defaultOpen = false,
  className = "",
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  return (
    <details
      open={defaultOpen}
      className={`disclosure group/d rounded-xl border border-border/80 bg-surface-2/70 ${className}`}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors duration-150 select-none hover:bg-black/[0.02]">
        <ChevronRightIcon className="disclosure-chevron size-4 text-subtle transition-transform duration-200 ease-out" />
        {title}
      </summary>
      <div className="px-3.5 pt-1 pb-3.5">{children}</div>
    </details>
  );
}

export function Badge({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      style={style}
      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${className}`}
    >
      {children}
    </span>
  );
}

export function ColorDot({ color, className = "size-2.5" }: { color: string; className?: string }) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full ring-2 ring-white ${className}`}
      style={{ background: color }}
    />
  );
}
