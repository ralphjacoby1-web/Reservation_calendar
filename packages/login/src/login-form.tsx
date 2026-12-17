"use client";

import { useActionState } from "react";
import type { LoginAction, LoginLabels, LoginState } from "./types";

export function LoginForm({ action, labels }: { action: LoginAction; labels: LoginLabels }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(action, null);
  return (
    <form action={formAction} className="rl-form">
      <label className="rl-field">
        <span className="rl-sr-only">{labels.emailLabel}</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder={labels.emailPlaceholder}
          className="rl-input"
        />
      </label>
      <label className="rl-field">
        <span className="rl-sr-only">{labels.passwordLabel}</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder={labels.passwordPlaceholder}
          className="rl-input"
        />
      </label>
      {state?.error && (
        <div role="alert" className="rl-error">
          <svg viewBox="0 0 24 24" aria-hidden className="rl-error-icon">
            <path d="M12 3 2 20.5h20L12 3Z" />
            <path d="M12 10v4.5M12 17.5v.01" />
          </svg>
          <p>{state.error}</p>
        </div>
      )}
      <button type="submit" disabled={pending} className="rl-button">
        {pending ? labels.submitting : labels.submit}
        {!pending && (
          <svg viewBox="0 0 24 24" aria-hidden className="rl-button-arrow">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        )}
      </button>
    </form>
  );
}
