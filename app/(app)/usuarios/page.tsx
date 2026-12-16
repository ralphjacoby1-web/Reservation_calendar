import { Card, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/data";
import { ChangePasswordForm, DeleteUserButton, NewUserForm } from "./forms";

export default async function UsersPage() {
  const { user, supabase } = await requireUser();
  const { data: profiles } = await supabase.from("profiles").select("id, email, full_name").order("full_name");

  return (
    <div className="max-w-4xl space-y-6">
      <PageTitle>Usuarios</PageTitle>
      <Card>
        <p className="mb-3 text-sm text-muted">Todos los usuarios tienen los mismos permisos.</p>
        <ul className="divide-y divide-border">
          {(profiles ?? []).map((p) => (
            <li key={p.id} className="flex items-center justify-between py-2 text-sm">
              <span>
                <span className="font-medium">{p.full_name || "Sin nombre"}</span>{" "}
                <span className="text-muted">{p.email}</span>
                {p.id === user.id && <span className="ml-2 text-xs text-muted">(vos)</span>}
              </span>
              {p.id !== user.id && <DeleteUserButton id={p.id} label={p.full_name || p.email || "este usuario"} />}
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="mb-3 font-medium">Agregar usuario</h2>
        <NewUserForm />
      </Card>
      <Card>
        <h2 className="mb-3 font-medium">Mi contraseña</h2>
        <ChangePasswordForm />
      </Card>
    </div>
  );
}
