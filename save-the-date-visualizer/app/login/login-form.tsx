"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={action} className="mt-12 text-left">
      <label htmlFor="password" className="caps">
        Mot de passe
      </label>
      {/* 16px or more: iOS doesn't zoom on focus. suppressHydrationWarning: password managers
          (Keeper…) add their own attributes to this field before React hydrates it. */}
      <input
        suppressHydrationWarning
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        autoFocus
        className="mt-2 w-full rounded-none border-0 border-b border-rule bg-transparent py-2 text-xl outline-none transition-colors focus:border-ink"
      />
      {state.error && (
        <p role="alert" className="mt-3 text-danger">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="caps mt-10 w-full cursor-pointer border border-ink py-4 transition-colors hover:bg-ink hover:text-paper disabled:cursor-default disabled:opacity-50"
      >
        {pending ? "Vérification…" : "Entrer"}
      </button>
    </form>
  );
}
