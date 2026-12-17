"use client";

import { useActionState } from "react";
import { ErrorList } from "@/components/ui";
import { ArrowRightIcon } from "@/components/ui/icons";
import { login, type LoginState } from "./actions";

const pillInput =
  "h-12 w-full rounded-full border border-border-strong bg-input px-5 text-base text-foreground placeholder:text-subtle transition-[border-color,box-shadow] duration-150 focus:border-zinc-500 focus:ring-2 focus:ring-white/10 focus:outline-none sm:text-sm";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, null);
  return (
    <form action={action} className="space-y-3">
      <label className="block">
        <span className="sr-only">Email</span>
        <input name="email" type="email" autoComplete="email" required placeholder="Tu email" className={pillInput} />
      </label>
      <label className="block">
        <span className="sr-only">Contraseña</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="Tu contraseña"
          className={pillInput}
        />
      </label>
      <ErrorList errors={state?.error ? [state.error] : undefined} />
      <button
        type="submit"
        disabled={pending}
        className="group mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary-hover disabled:opacity-60"
      >
        {pending ? "Entrando…" : "Entrar"}
        {!pending && (
          <ArrowRightIcon className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" />
        )}
      </button>
    </form>
  );
}
