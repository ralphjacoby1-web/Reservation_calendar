import { Card, Disclosure, PageTitle, SectionTitle } from "@/components/ui";
import { KeyIcon } from "@/components/ui/icons";
import { isAdminMetadata } from "@/lib/admin";
import { requireUser } from "@/lib/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { ChangePasswordForm, DeleteUserButton, NewUserForm } from "./forms";

export default async function UsersPage() {
  const { user, supabase } = await requireUser();
  const [{ data: profiles }, { data: authUsers }] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name").order("full_name"),
    createAdminClient().auth.admin.listUsers({ perPage: 1000 }),
  ]);
  const list = profiles ?? [];
  // Se lee directo de Supabase: si cambia el rol, se ve al recargar.
  const adminIds = new Set((authUsers?.users ?? []).filter((u) => isAdminMetadata(u.app_metadata)).map((u) => u.id));
  const amAdmin = adminIds.has(user.id);

  return (
    <div className="max-w-4xl space-y-6">
      <PageTitle
        description={
          amAdmin
            ? "Solo vos podés agregar o quitar usuarios. El resto puede usar todo lo demás."
            : "Solo el administrador puede agregar o quitar usuarios. Si necesitás sumar a alguien, pedíselo."
        }
      >
        Usuarios
      </PageTitle>

      <Card flush>
        <div className="px-4 pt-4 sm:px-5 sm:pt-5">
          <SectionTitle hint={`${list.length} ${list.length === 1 ? "usuario" : "usuarios"} con acceso`}>
            Personas con acceso
          </SectionTitle>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-border bg-surface-2 text-left text-xs font-medium text-subtle">
              <th className="px-4 py-2.5 font-medium sm:px-5">Nombre</th>
              <th className="hidden px-5 py-2.5 font-medium sm:table-cell">Email</th>
              {amAdmin && <th className="px-4 py-2.5 text-right font-medium sm:px-5">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {list.map((p) => {
              const label = p.full_name || p.email || "?";
              return (
                <tr
                  key={p.id}
                  className="border-b border-border/70 transition-colors duration-150 last:border-b-0 hover:bg-white/[0.03]"
                >
                  <td className="px-4 py-3 sm:px-5">
                    <span className="flex items-center gap-2.5">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent/15 text-xs font-semibold text-accent">
                        {label[0].toUpperCase()}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-medium">{p.full_name || "Sin nombre"}</span>
                        {/* En el celular el email va debajo del nombre. */}
                        <span className="block truncate text-xs text-muted sm:hidden">{p.email}</span>
                      </span>
                      {adminIds.has(p.id) && (
                        <span className="rounded-md bg-accent/15 px-1.5 py-0.5 text-[11px] font-semibold text-accent">
                          admin
                        </span>
                      )}
                      {p.id === user.id && (
                        <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[11px] font-semibold text-muted">
                          vos
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="hidden px-5 py-3 text-muted sm:table-cell">{p.email}</td>
                  {amAdmin && (
                    <td className="px-4 py-3 text-right sm:px-5">
                      {p.id !== user.id && !adminIds.has(p.id) && (
                        <DeleteUserButton id={p.id} label={p.full_name || p.email || "este usuario"} />
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {amAdmin && (
        <Card>
          <SectionTitle hint="La persona entra con este email y la contraseña que le pases.">
            Agregar usuario
          </SectionTitle>
          <NewUserForm />
        </Card>
      )}

      <Disclosure
        className="bg-surface-2"
        title={
          <span className="flex items-center gap-2">
            <KeyIcon className="size-4 text-subtle" />
            Cambiar mi contraseña
          </span>
        }
      >
        <div className="pt-2">
          <ChangePasswordForm />
        </div>
      </Disclosure>
    </div>
  );
}
