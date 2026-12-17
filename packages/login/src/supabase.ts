import type { LoginState } from "./types";

/** Cualquier cliente de Supabase (no hace falta que el paquete dependa de Supabase). */
type SupabaseLike = {
  auth: {
    signInWithPassword(credentials: { email: string; password: string }): Promise<{ error: unknown }>;
  };
};

export type SupabaseLoginMessages = { missing: string; invalid: string };

const defaultMessages: SupabaseLoginMessages = {
  missing: "Completá email y contraseña.",
  invalid: "Email o contraseña incorrectos.",
};

/**
 * Lee `email` y `password` del formulario y entra con Supabase.
 * Devuelve `null` si entró bien (ahí hacés `redirect(...)`), o el error para mostrar.
 */
export async function signInWithSupabase(
  supabase: SupabaseLike,
  formData: FormData,
  messages: Partial<SupabaseLoginMessages> = {},
): Promise<LoginState> {
  const m = { ...defaultMessages, ...messages };
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: m.missing };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? { error: m.invalid } : null;
}
