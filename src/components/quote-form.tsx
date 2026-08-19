"use client";

import { useActionState } from "react";
import { submitQuoteAction } from "@/app/actions/quote";
import type { ActionState } from "@/app/actions/auth";
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, Field, FormError, Input, Textarea } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import { QUOTE_STATUS_LABEL, type QuoteStatus } from "@/lib/enums";

const initial: ActionState = {};

export function QuoteForm({
  folio,
  canQuote,
  requiresNda,
  ndaGranted,
  closed,
  existing,
}: {
  folio: string;
  canQuote: boolean;
  requiresNda: boolean;
  ndaGranted: boolean;
  closed: boolean;
  existing?: {
    folio: string;
    status: string;
    totalCents: number;
    leadTimeDays: number;
    submittedAt: Date | null;
  } | null;
}) {
  const [state, action, pending] = useActionState(submitQuoteAction, initial);

  if (existing && existing.status !== "DRAFT") {
    return (
      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle>Tu cotización</CardTitle>
          <Badge tone={existing.status === "AWARDED" ? "green" : "neutral"}>
            {QUOTE_STATUS_LABEL[existing.status as QuoteStatus]}
          </Badge>
        </CardHeader>
        <CardBody>
          <p className="font-mono text-xs text-steel-500">{existing.folio}</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-steel-900">
            {formatMoney(existing.totalCents)}
          </p>
          <p className="mt-1 text-sm text-steel-600">
            Entrega en {existing.leadTimeDays} días · enviada {formatDate(existing.submittedAt)}
          </p>
          {!closed && (
            <p className="mt-3 text-xs text-steel-500">
              Puedes reemplazarla enviando una nueva antes del cierre.
            </p>
          )}
        </CardBody>
      </Card>
    );
  }

  if (requiresNda && !ndaGranted) {
    return (
      <Card className="border-amber-300">
        <CardBody className="text-center">
          <p className="text-sm font-medium text-amber-900">Firma el NDA para poder cotizar</p>
          <p className="mt-1 text-xs text-amber-800">
            La plataforma no acepta propuestas de talleres sin convenio vigente en proyectos
            confidenciales.
          </p>
        </CardBody>
      </Card>
    );
  }

  if (closed || !canQuote) {
    return (
      <Card>
        <CardBody className="text-center text-sm text-steel-500">
          {closed ? "El plazo para cotizar cerró." : "No puedes cotizar esta solicitud."}
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Enviar cotización</CardTitle>
      </CardHeader>
      <CardBody>
        <form action={action} className="space-y-4">
          <input type="hidden" name="folio" value={folio} />
          <FormError message={state.error} />
          <Field label="Monto total (MXN)" required error={state.fieldErrors?.total}>
            <Input name="total" inputMode="decimal" placeholder="187200.00" required />
          </Field>
          <Field label="Tiempo de entrega (días)" required error={state.fieldErrors?.leadTimeDays}>
            <Input name="leadTimeDays" type="number" min={1} required />
          </Field>
          <Field label="Vigencia de la oferta" error={state.fieldErrors?.validUntil}>
            <Input name="validUntil" type="date" />
          </Field>
          <Field label="Condiciones de pago" error={state.fieldErrors?.paymentTerms}>
            <Input name="paymentTerms" placeholder="50% anticipo, 50% contra entrega" />
          </Field>
          <Field label="Notas" error={state.fieldErrors?.notes}>
            <Textarea name="notes" rows={3} placeholder="Alcance, exclusiones, material incluido…" />
          </Field>
          <Button type="submit" variant="accent" className="w-full" disabled={pending}>
            {pending ? "Enviando…" : "Enviar cotización"}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
