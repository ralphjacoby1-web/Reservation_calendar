import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Administrador = usuario con app_metadata.role = "admin" en Supabase.
 * app_metadata solo se puede cambiar con la clave secreta (o por SQL), así que
 * nadie puede darse el rol a sí mismo desde la app.
 */
export function isAdminMetadata(appMetadata: unknown): boolean {
  return (
    typeof appMetadata === "object" && appMetadata !== null && (appMetadata as Record<string, unknown>).role === "admin"
  );
}

/** Consulta fresca a Supabase (no depende de la sesión guardada en el navegador). */
export async function isAdmin(userId: string): Promise<boolean> {
  const { data, error } = await createAdminClient().auth.admin.getUserById(userId);
  if (error || !data.user) return false;
  return isAdminMetadata(data.user.app_metadata);
}
