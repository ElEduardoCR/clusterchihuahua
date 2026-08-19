"use client";

import { useActionState, useState } from "react";
import { createRfqAction } from "@/app/actions/rfq";
import type { ActionState } from "@/app/actions/auth";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  FormError,
  Input,
  LockIcon,
  Select,
  Textarea,
} from "@/components/ui";
import { CAPABILITY_CATEGORY_LABEL, EXPORT_REGIME_LABEL, type CapabilityCategory } from "@/lib/enums";

const initial: ActionState = {};

type Item = { key: number };

export function RfqForm({
  kind,
  capabilities,
  workshops,
  ndaTemplates,
}: {
  kind: "TENDER" | "DIRECT";
  capabilities: { id: string; name: string; category: string }[];
  workshops: { id: string; tradeName: string; city: string }[];
  ndaTemplates: { id: string; name: string; version: number; isPlatformDefault: boolean }[];
}) {
  const [state, action, pending] = useActionState(createRfqAction, initial);
  const [items, setItems] = useState<Item[]>([{ key: 0 }]);
  const [requiresNda, setRequiresNda] = useState(false);
  const [exportRegime, setExportRegime] = useState("NONE");

  const isTender = kind === "TENDER";
  const grouped = capabilities.reduce<Record<string, typeof capabilities>>((acc, c) => {
    (acc[c.category] ??= []).push(c);
    return acc;
  }, {});

  const exportRequiresNda = exportRegime !== "NONE";
  const ndaOn = requiresNda || exportRequiresNda;

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <input type="hidden" name="kind" value={kind} />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Qué necesitas</CardTitle>
          </CardHeader>
          <CardBody className="space-y-4">
            <FormError message={state.error} />

            <Field label="Título" required error={state.fieldErrors?.title}>
              <Input
                name="title"
                required
                placeholder="Maquinado de 240 soportes en aluminio 6061"
              />
            </Field>

            <Field
              label="Resumen público"
              required
              error={state.fieldErrors?.publicSummary}
              hint="Lo ve todo el clúster, incluso sin NDA. Explica el trabajo sin revelar el secreto: proceso, volumen, material, plazo."
            >
              <Textarea name="publicSummary" rows={4} required minLength={20} />
            </Field>

            <Field
              label="Detalle técnico"
              error={state.fieldErrors?.privateDetails}
              hint={
                ndaOn
                  ? "Solo lo verán los talleres que firmen el NDA. Aquí van tolerancias, cliente final, restricciones."
                  : "Sin NDA activo, esta sección la verá cualquier taller con acceso a la solicitud."
              }
            >
              <Textarea name="privateDetails" rows={5} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Proceso principal" error={state.fieldErrors?.processType}>
                <Input name="processType" placeholder="Fresado CNC 3 ejes" />
              </Field>
              <Field label="Volumen total" error={state.fieldErrors?.quantity}>
                <Input name="quantity" type="number" min={1} placeholder="240" />
              </Field>
              <Field label="Unidad" error={state.fieldErrors?.unit}>
                <Input name="unit" defaultValue="pza" />
              </Field>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Partidas</CardTitle>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setItems((prev) => [...prev, { key: Date.now() }])}
            >
              Agregar partida
            </Button>
          </CardHeader>
          <CardBody className="space-y-4">
            {state.fieldErrors?.itemDescription && (
              <p className="text-sm font-medium text-red-700">{state.fieldErrors.itemDescription}</p>
            )}
            {items.map((item, idx) => (
              <div key={item.key} className="rounded-md border border-steel-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-xs text-steel-500">Partida {idx + 1}</span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      className="text-xs text-red-700 hover:underline"
                      onClick={() => setItems((prev) => prev.filter((i) => i.key !== item.key))}
                    >
                      Quitar
                    </button>
                  )}
                </div>
                <div className="space-y-3">
                  <Field label="Descripción" required>
                    <Input name="itemDescription" required placeholder="Soporte estructural maquinado" />
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Cantidad" required>
                      <Input name="itemQuantity" type="number" min={1} defaultValue={1} required />
                    </Field>
                    <Field label="Material">
                      <Input name="itemMaterial" placeholder="Aluminio 6061-T6" />
                    </Field>
                    <Field label="Proceso">
                      <Input name="itemProcess" placeholder="Fresado 3 ejes" />
                    </Field>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-steel-700">
                    <Checkbox name="itemConfidential" defaultChecked={ndaOn} />
                    Detalle de esta partida es confidencial
                  </label>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card className={ndaOn ? "border-amber-400" : undefined}>
          <CardHeader className={ndaOn ? "border-amber-200 bg-amber-50" : undefined}>
            <CardTitle className="flex items-center gap-2">
              <LockIcon className="size-4" />
              Confidencialidad
            </CardTitle>
          </CardHeader>
          <CardBody className="space-y-4">
            <label className="flex items-start gap-2 text-sm text-steel-800">
              <Checkbox
                name="requiresNda"
                className="mt-0.5"
                checked={ndaOn}
                onChange={(e) => setRequiresNda(e.target.checked)}
                disabled={exportRequiresNda}
              />
              <span>
                <strong>Este proyecto requiere NDA.</strong>
                <span className="mt-0.5 block text-xs text-steel-600">
                  El detalle técnico, las partidas confidenciales y los archivos quedan ocultos
                  hasta que cada taller firme el convenio. El aviso de que existe NDA sí es público:
                  los talleres necesitan saberlo antes de invertir tiempo.
                </span>
              </span>
            </label>
            {state.fieldErrors?.requiresNda && (
              <p className="text-xs font-medium text-red-700">{state.fieldErrors.requiresNda}</p>
            )}

            {ndaOn && (
              <div className="space-y-4 rounded-md border border-amber-200 bg-amber-50/60 p-4">
                <Field
                  label="Plantilla del convenio"
                  required
                  error={state.fieldErrors?.ndaTemplateId}
                >
                  <Select name="ndaTemplateId" required defaultValue={ndaTemplates[0]?.id ?? ""}>
                    {ndaTemplates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} v{t.version}
                        {t.isPlatformDefault ? " (estándar del clúster)" : ""}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field
                  label="Vigencia de la obligación (meses)"
                  error={state.fieldErrors?.ndaTermMonths}
                  hint="36 meses es lo habitual en manufactura. El secreto industrial subsiste mientras lo sea."
                >
                  <Input name="ndaTermMonths" type="number" min={6} max={240} defaultValue={36} />
                </Field>

                <Field
                  label="Cláusulas adicionales"
                  error={state.fieldErrors?.ndaExtraClauses}
                  hint="Se agregan al convenio estándar. Ej.: prohibir almacenar planos en nube pública."
                >
                  <Textarea name="ndaExtraClauses" rows={3} />
                </Field>
              </div>
            )}

            <Field
              label="Control de exportación"
              error={state.fieldErrors?.exportControlRegime}
              hint="Si los planos vienen de un programa de defensa o aeroespacial de EE. UU., decláralo. Activa el NDA de forma obligatoria."
            >
              <Select
                name="exportControlRegime"
                value={exportRegime}
                onChange={(e) => setExportRegime(e.target.value)}
              >
                {Object.entries(EXPORT_REGIME_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>

            {exportRequiresNda && (
              <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-900">
                <p className="font-semibold">Al declarar control de exportación:</p>
                <ul className="mt-1 space-y-0.5 text-xs">
                  <li>· El NDA queda activado obligatoriamente y no se puede desactivar.</li>
                  <li>· Se advierte a cada taller antes de firmar.</li>
                  <li>· Eres responsable de verificar que el taller pueda recibir esos datos.</li>
                </ul>
                <div className="mt-3">
                  <Textarea
                    name="exportControlNotes"
                    rows={2}
                    placeholder="Indica qué parte de la información está controlada y qué restricciones aplican."
                  />
                </div>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <aside className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Plazos y entrega</CardTitle>
          </CardHeader>
          <CardBody className="space-y-4">
            <Field
              label="Cierre de propuestas"
              required={isTender}
              error={state.fieldErrors?.closesAt}
            >
              <Input name="closesAt" type="date" required={isTender} />
            </Field>
            <Field label="Entrega requerida" error={state.fieldErrors?.requiredDeliveryAt}>
              <Input name="requiredDeliveryAt" type="date" />
            </Field>
            <Field label="Ciudad de entrega" error={state.fieldErrors?.deliveryCity}>
              <Input name="deliveryCity" placeholder="Chihuahua" />
            </Field>
            <Field label="Incoterm" error={state.fieldErrors?.incoterm}>
              <Select name="incoterm" defaultValue="">
                <option value="">Sin especificar</option>
                {["EXW", "FCA", "DAP", "DDP", "CPT"].map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </Select>
            </Field>
          </CardBody>
        </Card>

        {isTender && (
          <Card>
            <CardHeader>
              <CardTitle>Visibilidad</CardTitle>
            </CardHeader>
            <CardBody>
              <Field label="Quién puede ver esta licitación" error={state.fieldErrors?.visibility}>
                <Select name="visibility" defaultValue="PUBLIC">
                  <option value="PUBLIC">Todo el clúster (abierta)</option>
                  <option value="INVITE_ONLY">Solo talleres que yo invite</option>
                </Select>
              </Field>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>
              {isTender ? "Invitar talleres (opcional)" : "A quién le pides cotización"}
            </CardTitle>
          </CardHeader>
          <CardBody>
            {state.fieldErrors?.invitedWorkshopIds && (
              <p className="mb-2 text-xs font-medium text-red-700">
                {state.fieldErrors.invitedWorkshopIds}
              </p>
            )}
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {workshops.map((w) => (
                <label key={w.id} className="flex items-start gap-2 text-sm text-steel-700">
                  <Checkbox name="invitedWorkshopIds" value={w.id} className="mt-0.5" />
                  <span>
                    {w.tradeName}
                    <span className="block text-xs text-steel-500">{w.city}</span>
                  </span>
                </label>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Procesos requeridos</CardTitle>
          </CardHeader>
          <CardBody className="max-h-72 space-y-3 overflow-y-auto">
            {Object.entries(grouped).map(([category, caps]) => (
              <div key={category}>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-steel-500">
                  {CAPABILITY_CATEGORY_LABEL[category as CapabilityCategory] ?? category}
                </p>
                {caps.map((c) => (
                  <label key={c.id} className="flex items-start gap-2 text-sm text-steel-700">
                    <Checkbox name="capabilityIds" value={c.id} className="mt-0.5" />
                    {c.name}
                  </label>
                ))}
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Archivos</CardTitle>
          </CardHeader>
          <CardBody>
            <input
              type="file"
              name="attachments"
              multiple
              className="w-full text-sm text-steel-700 file:mr-3 file:rounded file:border file:border-steel-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium"
            />
            <p className="mt-2 text-xs text-steel-500">
              Planos, modelos STEP, especificaciones. Máximo 25 MB por archivo.
              {ndaOn && " Se marcarán como protegidos por NDA automáticamente."}
            </p>
          </CardBody>
        </Card>

        <Button type="submit" variant="accent" className="w-full" size="lg" disabled={pending}>
          {pending ? "Publicando…" : isTender ? "Publicar licitación" : "Enviar solicitud"}
        </Button>
      </aside>
    </form>
  );
}
