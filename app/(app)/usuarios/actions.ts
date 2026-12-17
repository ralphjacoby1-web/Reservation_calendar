"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/data";
import { isAdmin, isAdminMetadata } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export type FormState = { errors: string[]; message?: string } | null;

const newUserSchema = z.object({
  full_name: z.string().trim().min(1, { message: "Falta el nombre" }),
  email: z.string().trim().toLowerCase().email({ message: "Email inválido" }),
  password: z.string().min(8, { message: "La contraseña tiene que tener al menos 8 caracteres" }),
});

const NOT_ADMIN = "Solo el administrador puede agregar o quitar usuarios.";

export async function createUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireUser();
  if (!(await isAdmin(user.id))) return { errors: [NOT_ADMIN] };
  const parsed = newUserSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: parsed.error.issues.map((i) => i.message) };
  const { email, password, full_name } = parsed.data;

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });
  if (error) return { errors: [`No se pudo crear el usuario: ${error.message}`] };

  revalidatePath("/usuarios");
  return {
    errors: [],
    message: `Listo. ${full_name} ya puede entrar con ${email} y la contraseña que pusiste.`,
  };
}

export async function deleteUser(formData: FormData): Promise<void> {
  const { user } = await requireUser();
  const id = String(formData.get("id") ?? "");
  if (!id || id === user.id) return; // No se puede borrar a uno mismo.
  if (!(await isAdmin(user.id))) throw new Error(NOT_ADMIN);
  const admin = createAdminClient();
  // Un administrador nunca se puede borrar desde la app.
  const { data: target } = await admin.auth.admin.getUserById(id);
  if (target.user && isAdminMetadata(target.user.app_metadata)) throw new Error("No se puede borrar al administrador.");
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) throw new Error(`No se pudo borrar el usuario: ${error.message}`);
  revalidatePath("/usuarios");
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { errors: ["La contraseña tiene que tener al menos 8 caracteres"] };
  if (password !== confirm) return { errors: ["Las contraseñas no coinciden"] };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { errors: [`No se pudo cambiar: ${error.message}`] };
  return { errors: [], message: "Contraseña cambiada." };
}
