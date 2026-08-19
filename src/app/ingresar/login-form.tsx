"use client";

import { useActionState } from "react";
import { loginAction, type ActionState } from "@/app/actions/auth";
import { Button, Field, FormError, Input } from "@/components/ui";

const initial: ActionState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initial);

  return (
    <form action={action} className="space-y-4">
      <FormError message={state.error} />
      <Field label="Correo electrónico" required error={state.fieldErrors?.email}>
        <Input name="email" type="email" autoComplete="email" required placeholder="tu@taller.mx" />
      </Field>
      <Field label="Contraseña" required error={state.fieldErrors?.password}>
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Verificando…" : "Ingresar"}
      </Button>
      <p className="rounded border border-steel-200 bg-steel-50 px-3 py-2 text-xs text-steel-600">
        Datos de demostración: <span className="font-mono">rocio@precisiondelicias.mx</span> ·{" "}
        <span className="font-mono">Cluster2026!</span>
      </p>
    </form>
  );
}
