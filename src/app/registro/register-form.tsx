"use client";

import { useActionState } from "react";
import { registerAction, type ActionState } from "@/app/actions/auth";
import { Button, Field, FormError, Input } from "@/components/ui";

const initial: ActionState = {};

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, initial);

  return (
    <form action={action} className="space-y-4">
      <FormError message={state.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre(s)" required error={state.fieldErrors?.firstName}>
          <Input name="firstName" required autoComplete="given-name" />
        </Field>
        <Field label="Apellidos" required error={state.fieldErrors?.lastName}>
          <Input name="lastName" required autoComplete="family-name" />
        </Field>
      </div>
      <Field label="Correo electrónico" required error={state.fieldErrors?.email}>
        <Input name="email" type="email" required autoComplete="email" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Cargo" error={state.fieldErrors?.jobTitle} hint="Ej. Gerente de operaciones">
          <Input name="jobTitle" />
        </Field>
        <Field label="Teléfono" error={state.fieldErrors?.phone}>
          <Input name="phone" type="tel" autoComplete="tel" />
        </Field>
      </div>
      <Field
        label="Contraseña"
        required
        error={state.fieldErrors?.password}
        hint="Mínimo 10 caracteres."
      >
        <Input name="password" type="password" required autoComplete="new-password" minLength={10} />
      </Field>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Creando cuenta…" : "Continuar"}
      </Button>
      <p className="text-xs text-steel-500">
        Al continuar aceptas los{" "}
        <a href="/legal/terminos" className="underline underline-offset-2">
          términos de uso
        </a>{" "}
        y el{" "}
        <a href="/legal/privacidad" className="underline underline-offset-2">
          aviso de privacidad
        </a>
        .
      </p>
    </form>
  );
}
