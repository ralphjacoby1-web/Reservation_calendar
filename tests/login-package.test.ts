import { describe, expect, it, vi } from "vitest";
import { signInWithSupabase } from "ralph-login/supabase";

function form(email: string, password: string) {
  const f = new FormData();
  f.set("email", email);
  f.set("password", password);
  return f;
}

describe("signInWithSupabase", () => {
  it("pide completar los campos sin llamar a Supabase", async () => {
    const signInWithPassword = vi.fn();
    const result = await signInWithSupabase({ auth: { signInWithPassword } }, form(" ", ""));
    expect(result).toEqual({ error: "Completá email y contraseña." });
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("devuelve null si entra bien, con el email sin espacios", async () => {
    const signInWithPassword = vi.fn().mockResolvedValue({ error: null });
    const result = await signInWithSupabase({ auth: { signInWithPassword } }, form(" ana@x.com ", "clave"));
    expect(result).toBeNull();
    expect(signInWithPassword).toHaveBeenCalledWith({ email: "ana@x.com", password: "clave" });
  });

  it("muestra el mensaje de error (personalizable) si falla", async () => {
    const signInWithPassword = vi.fn().mockResolvedValue({ error: new Error("x") });
    const result = await signInWithSupabase({ auth: { signInWithPassword } }, form("a@b.c", "mal"), {
      invalid: "No.",
    });
    expect(result).toEqual({ error: "No." });
  });
});
