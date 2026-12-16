"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/data";

export type FormState = { errors: string[]; ok?: boolean } | null;

const propertySchema = z.object({
  name: z.string().trim().min(1, { message: "Falta el nombre" }),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, { message: "Color inválido" }),
  address: z
    .string()
    .trim()
    .transform((s) => (s === "" ? null : s)),
  sort_order: z.coerce.number().int().default(0),
  active: z.boolean(),
});

export async function saveProperty(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = String(formData.get("id") ?? "") || undefined;
  const parsed = propertySchema.safeParse({
    name: String(formData.get("name") ?? ""),
    color: String(formData.get("color") ?? "#3b82f6"),
    address: String(formData.get("address") ?? ""),
    sort_order: String(formData.get("sort_order") ?? "0") || "0",
    active: formData.get("active") === "on",
  });
  if (!parsed.success) return { errors: parsed.error.issues.map((i) => i.message) };

  const { error } = id
    ? await supabase.from("properties").update(parsed.data).eq("id", id)
    : await supabase.from("properties").insert(parsed.data);
  if (error) return { errors: [`No se pudo guardar: ${error.message}`] };

  revalidatePath("/propiedades");
  revalidatePath("/calendario");
  return { errors: [], ok: true };
}
