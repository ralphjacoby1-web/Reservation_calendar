/** Lo que devuelve la acción de login: `null` si salió bien, o un mensaje de error. */
export type LoginState = { error: string } | null;

/**
 * Función que recibe el formulario (campos `email` y `password`) y hace el login.
 * Normalmente es una Server Action ("use server") del proyecto que usa el paquete.
 */
export type LoginAction = (prev: LoginState, formData: FormData) => Promise<LoginState>;

export type LoginLabels = {
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  submit: string;
  submitting: string;
};

/** Colores de la pantalla. Cualquier color CSS sirve (#hex, rgb(), var(--algo)…). */
export type LoginTheme = {
  background: string;
  foreground: string;
  muted: string;
  subtle: string;
  logo: string;
  border: string;
  inputBackground: string;
  inputBorder: string;
  inputFocusBorder: string;
  buttonBackground: string;
  buttonHover: string;
  buttonText: string;
  error: string;
};

export const defaultLabels: LoginLabels = {
  emailLabel: "Email",
  emailPlaceholder: "Tu email",
  passwordLabel: "Contraseña",
  passwordPlaceholder: "Tu contraseña",
  submit: "Entrar",
  submitting: "Entrando…",
};

export const defaultTheme: LoginTheme = {
  background: "#0a0a0a",
  foreground: "#fafafa",
  muted: "#a3a3a3",
  subtle: "#737373",
  logo: "#f5f2ec",
  border: "#262626",
  inputBackground: "#0f0f0f",
  inputBorder: "#3a3a3a",
  inputFocusBorder: "#71717a",
  buttonBackground: "#fafafa",
  buttonHover: "#e5e5e5",
  buttonText: "#0a0a0a",
  error: "#ef4444",
};
