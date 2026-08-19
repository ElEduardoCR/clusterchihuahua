"use client";

import { useActionState } from "react";
import { createWorkshopAction, type ActionState } from "@/app/actions/auth";
import { Button, Checkbox, Field, FormError, Input, Select, Textarea } from "@/components/ui";
import { CAPABILITY_CATEGORY_LABEL, COMPANY_SIZE_LABEL, type CapabilityCategory } from "@/lib/enums";

const initial: ActionState = {};

type Capability = { id: string; name: string; category: string };
type Certification = { id: string; name: string };

const CIUDADES = [
  "Chihuahua",
  "Ciudad Juárez",
  "Delicias",
  "Cuauhtémoc",
  "Hidalgo del Parral",
  "Camargo",
  "Jiménez",
  "Nuevo Casas Grandes",
  "Meoqui",
  "Otra",
];

export function WorkshopForm({
  capabilities,
  certifications,
}: {
  capabilities: Capability[];
  certifications: Certification[];
}) {
  const [state, action, pending] = useActionState(createWorkshopAction, initial);

  const grouped = capabilities.reduce<Record<string, Capability[]>>((acc, c) => {
    (acc[c.category] ??= []).push(c);
    return acc;
  }, {});

  return (
    <form action={action} className="space-y-6">
      <FormError message={state.error} />

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-steel-900">Identificación</legend>
        <Field
          label="Razón social"
          required
          error={state.fieldErrors?.legalName}
          hint="Como aparece en tu constitutiva. Es el nombre que se usará en los NDA."
        >
          <Input name="legalName" required placeholder="Maquinados del Norte, S.A. de C.V." />
        </Field>
        <Field label="Nombre comercial" required error={state.fieldErrors?.tradeName}>
          <Input name="tradeName" required placeholder="Maquinados del Norte" />
        </Field>
        <Field
          label="RFC"
          error={state.fieldErrors?.rfc}
          hint="Obligatorio para firmar NDA y para adjudicar trabajos."
        >
          <Input name="rfc" placeholder="MNO180514QK3" className="font-mono uppercase" />
        </Field>
        <Field label="Descripción" error={state.fieldErrors?.description}>
          <Textarea
            name="description"
            rows={3}
            placeholder="Qué hacen, en qué son fuertes, a qué industrias sirven."
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-steel-900">Ubicación y contacto</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ciudad" required error={state.fieldErrors?.city}>
            <Select name="city" required defaultValue="Chihuahua">
              {CIUDADES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Estado" error={state.fieldErrors?.state}>
            <Input name="state" defaultValue="Chihuahua" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Teléfono" error={state.fieldErrors?.phone}>
            <Input name="phone" type="tel" />
          </Field>
          <Field label="Correo de contacto" error={state.fieldErrors?.contactEmail}>
            <Input name="contactEmail" type="email" />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Sitio web" error={state.fieldErrors?.website}>
            <Input name="website" type="url" placeholder="https://" />
          </Field>
          <Field label="Tamaño de la empresa" error={state.fieldErrors?.employeeCount}>
            <Select name="employeeCount" defaultValue="">
              <option value="">Seleccionar…</option>
              {Object.entries(COMPANY_SIZE_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold text-steel-900">Capacidades</legend>
        <p className="mb-3 mt-1 text-xs text-steel-500">
          Marca todo lo que realmente puedes hacer en casa. Es como te van a encontrar.
        </p>
        {state.fieldErrors?.capabilityIds && (
          <p className="mb-2 text-xs font-medium text-red-700">{state.fieldErrors.capabilityIds}</p>
        )}
        <div className="space-y-4">
          {Object.entries(grouped).map(([category, caps]) => (
            <div key={category}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-steel-500">
                {CAPABILITY_CATEGORY_LABEL[category as CapabilityCategory] ?? category}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {caps.map((c) => (
                  <label key={c.id} className="flex items-start gap-2 text-sm text-steel-700">
                    <Checkbox name="capabilityIds" value={c.id} className="mt-0.5" />
                    {c.name}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-semibold text-steel-900">Certificaciones</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {certifications.map((c) => (
            <label key={c.id} className="flex items-start gap-2 text-sm text-steel-700">
              <Checkbox name="certificationIds" value={c.id} className="mt-0.5" />
              {c.name}
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-steel-500">
          La coordinación del clúster puede pedirte el certificado para marcarlo como verificado.
        </p>
      </fieldset>

      <fieldset className="space-y-3 rounded-md border border-steel-200 bg-steel-50 p-4">
        <legend className="px-1 text-sm font-semibold text-steel-900">Confidencialidad</legend>
        <label className="flex items-start gap-2 text-sm text-steel-700">
          <Checkbox name="acceptsNdaWork" defaultChecked className="mt-0.5" />
          <span>
            Aceptamos trabajos bajo convenio de confidencialidad (NDA).
            <span className="block text-xs text-steel-500">
              Podrás ver y firmar cada NDA antes de acceder al material técnico.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm text-steel-700">
          <Checkbox name="exportControlAware" className="mt-0.5" />
          <span>
            Conocemos los regímenes de control de exportación (ITAR / EAR).
            <span className="block text-xs text-steel-500">
              Necesario para participar en proyectos de defensa o aeroespacial de origen
              estadounidense.
            </span>
          </span>
        </label>
      </fieldset>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Registrando…" : "Registrar taller"}
      </Button>
      <p className="text-xs text-steel-500">
        Tu taller quedará en estado <strong>pendiente de verificación</strong>. Podrás navegar el
        clúster, pero para publicar o cotizar la coordinación debe verificarte.
      </p>
    </form>
  );
}
