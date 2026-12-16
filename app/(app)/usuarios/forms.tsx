"use client";

import { useActionState } from "react";
import { Button, ErrorList, Field, Notice, NudgeIcon, inputClass } from "@/components/ui";
import { PlusIcon } from "@/components/ui/icons";
import { changePassword, createUser, deleteUser, type FormState } from "./actions";

export function NewUserForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createUser, null);
  return (
    <form action={action} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Field label="Nombre">
          <input name="full_name" required className={inputClass} />
        </Field>
        <Field label="Email">
          <input name="email" type="email" required className={inputClass} />
        </Field>
        <Field label="Contraseña inicial" hint="Mínimo 8 caracteres. Pasásela a la persona.">
          <input name="password" type="text" minLength={8} required autoComplete="off" className={inputClass} />
        </Field>
      </div>
      <ErrorList errors={state?.errors} />
      {state?.message && <Notice>{state.message}</Notice>}
      <Button type="submit" disabled={pending}>
        {!pending && (
          <NudgeIcon>
            <PlusIcon />
          </NudgeIcon>
        )}
        {pending ? "Creando…" : "Crear usuario"}
      </Button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, null);
  return (
    <form action={action} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label="Nueva contraseña">
          <input
            name="password"
            type="password"
            minLength={8}
            required
            autoComplete="new-password"
            className={inputClass}
          />
        </Field>
        <Field label="Repetir">
          <input
            name="confirm"
            type="password"
            minLength={8}
            required
            autoComplete="new-password"
            className={inputClass}
          />
        </Field>
      </div>
      <ErrorList errors={state?.errors} />
      {state?.message && <Notice>{state.message}</Notice>}
      <Button type="submit" variant="secondary" disabled={pending}>
        Cambiar mi contraseña
      </Button>
    </form>
  );
}

export function DeleteUserButton({ id, label }: { id: string; label: string }) {
  return (
    <form
      action={deleteUser}
      onSubmit={(e) => {
        if (!window.confirm(`¿Quitarle el acceso a ${label}?`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-medium text-danger transition-colors duration-150 hover:bg-danger/[0.07]">
        Quitar acceso
      </button>
    </form>
  );
}
