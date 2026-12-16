"use client";

import { useActionState } from "react";
import { Button, ErrorList, Field, inputClass } from "@/components/ui";
import { ArrowRightIcon } from "@/components/ui/icons";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, null);
  return (
    <form action={action} className="space-y-4">
      <Field label="Email">
        <input name="email" type="email" autoComplete="email" required className={inputClass} />
      </Field>
      <Field label="Contraseña">
        <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </Field>
      <ErrorList errors={state?.error ? [state.error] : undefined} />
      <Button type="submit" disabled={pending} className="h-10 w-full">
        {pending ? "Entrando…" : "Entrar"}
        {!pending && (
          <ArrowRightIcon className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" />
        )}
      </Button>
    </form>
  );
}
