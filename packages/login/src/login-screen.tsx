import type { CSSProperties, ReactNode } from "react";
import { LoginForm } from "./login-form";
import {
  defaultLabels,
  defaultTheme,
  type LoginAction,
  type LoginLabels,
  type LoginTheme,
} from "./types";

export type LoginScreenProps = {
  /** Hace el login con el email y la contraseña del formulario. */
  action: LoginAction;
  /** Logo de arriba (un <svg>, un <img>, o lo que sea). Toma el color `theme.logo`. */
  logo?: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  /**
   * Imagen del panel derecho (solo en pantallas grandes). Una URL ("/mi-imagen.png")
   * o una imagen importada (`import arte from "./arte.png"`). `null` saca el panel.
   */
  image?: string | { src: string } | null;
  /** "pixelated" mantiene nítidas las imágenes tipo pixel/dither. */
  imageRendering?: "auto" | "pixelated";
  /** Textitos del pie, separados por un punto. */
  footer?: ReactNode[];
  /** Algo extra debajo del formulario (por ejemplo, "¿Olvidaste tu contraseña?"). */
  belowForm?: ReactNode;
  labels?: Partial<LoginLabels>;
  theme?: Partial<LoginTheme>;
  className?: string;
};

const themeVars: Record<keyof LoginTheme, string> = {
  background: "--rl-bg",
  foreground: "--rl-fg",
  muted: "--rl-muted",
  subtle: "--rl-subtle",
  logo: "--rl-logo",
  border: "--rl-border",
  inputBackground: "--rl-input-bg",
  inputBorder: "--rl-input-border",
  inputFocusBorder: "--rl-input-focus",
  buttonBackground: "--rl-button-bg",
  buttonHover: "--rl-button-hover",
  buttonText: "--rl-button-fg",
  error: "--rl-error",
};

/**
 * Pantalla de login completa: formulario a la izquierda y panel con imagen a la
 * derecha. Funciona como Server Component (y también desde un Client Component).
 */
export function LoginScreen({
  action,
  logo,
  title = "¡Hola de nuevo!",
  subtitle,
  image,
  imageRendering = "pixelated",
  footer,
  belowForm,
  labels,
  theme,
  className,
}: LoginScreenProps) {
  const colors = { ...defaultTheme, ...theme };
  const style = Object.fromEntries(
    (Object.keys(themeVars) as (keyof LoginTheme)[]).map((k) => [themeVars[k], colors[k]]),
  ) as CSSProperties;
  const imageUrl = typeof image === "string" ? image : image?.src;

  return (
    <main className={["rl-root", imageUrl ? "rl-with-image" : "", className ?? ""].join(" ").trim()} style={style}>
      <section className="rl-side">
        <div className="rl-center">
          <div className="rl-box">
            <div className="rl-header">
              {logo && <div className="rl-logo">{logo}</div>}
              {title && <h1 className="rl-title">{title}</h1>}
              {subtitle && <p className="rl-subtitle">{subtitle}</p>}
            </div>
            <LoginForm action={action} labels={{ ...defaultLabels, ...labels }} />
            {belowForm && <div className="rl-below">{belowForm}</div>}
          </div>
        </div>
        {footer && footer.length > 0 && (
          <footer className="rl-footer">
            {footer.map((item, i) => (
              <span key={i} className="rl-footer-item">
                {i > 0 && <span aria-hidden>·</span>}
                {item}
              </span>
            ))}
          </footer>
        )}
      </section>

      {imageUrl && (
        <aside aria-hidden className="rl-art">
          <div className="rl-art-image" style={{ backgroundImage: `url(${imageUrl})`, imageRendering }} />
        </aside>
      )}
    </main>
  );
}
