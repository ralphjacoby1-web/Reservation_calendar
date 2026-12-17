"use server";

import { redirect } from "next/navigation";
import { signInWithSupabase } from "ralph-login/supabase";
import type { LoginState } from "ralph-login";
import { createClient } from "@/lib/supabase/server";

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const result = await signInWithSupabase(await createClient(), formData);
  if (result) return result;
  redirect("/calendario");
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
