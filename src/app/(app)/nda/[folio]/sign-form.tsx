"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { signNdaAction } from "@/app/actions/nda";
import type { ActionState } from "@/app/actions/auth";
import { Button, Card, CardBody, CardHeader, CardTitle, Checkbox, Field, FormError, Input } from "@/components/ui";
import { Markdown } from "@/lib/markdown";

const initial: ActionState = {};

/**
 * Flujo de aceptacion (clickwrap reforzado).
 *
 * El boton de firmar permanece deshabilitado hasta que el usuario recorre el
 * documento completo. No es un detalle de UX: en una impugnacion, lo que se
 * discute es si hubo oportunidad real de conocer el texto. Que el sistema
 * registre "se recorrio hasta el final" y que el boton no exista antes de eso
 * es justamente la evidencia de que si la hubo.
 */
export function NdaSignForm({
  folio,
  documentText,
  documentHash,
  defaults,
}: {
  folio: string;
  documentText: string;
  documentHash: string;
  defaults: {
    signerName: string;
    signerTitle: string;
    workshopLegalName: string;
    workshopRfc: string;
  };
}) {
  const [state, action, pending] = useActionState(signNdaAction, initial);
  const [scrolled, setScrolled] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    function check() {
      const node = scrollRef.current;
      if (!node) return;
      const atEnd = node.scrollTop + node.clientHeight >= node.scrollHeight - 24;
      // Documento más corto que el contenedor: no hay nada que recorrer.
      if (atEnd || node.scrollHeight <= node.clientHeight + 24) setScrolled(true);
    }

    check();
    el.addEventListener("scroll", check, { passive: true });
    return () => el.removeEventListener("scroll", check);
  }, []);

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <input type="hidden" name="folio" value={folio} />
      <input type="hidden" name="scrolledToEnd" value={String(scrolled)} />

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Texto íntegro del convenio</CardTitle>
          <span
            className={
              scrolled
                ? "text-xs font-medium text-emerald-700"
                : "text-xs font-medium text-amber-700"
            }
          >
            {scrolled ? "Documento recorrido completo" : "Desplázate hasta el final para continuar"}
          </span>
        </CardHeader>
        <CardBody className="p-0">
          <div
            ref={scrollRef}
            className="max-h-150 overflow-y-auto px-6 py-4 text-sm text-steel-800"
            tabIndex={0}
          >
            <Markdown source={documentText} />
            <div className="mt-8 rounded border border-steel-200 bg-steel-50 p-3">
              <p className="text-xs uppercase tracking-wide text-steel-500">
                Huella del documento (SHA-256)
              </p>
              <p className="mt-1 break-all font-mono text-xs text-steel-700">{documentHash}</p>
            </div>
          </div>
        </CardBody>
      </Card>

      <aside className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Datos de quien firma</CardTitle>
          </CardHeader>
          <CardBody className="space-y-4">
            <FormError message={state.error} />

            <Field
              label="Nombre completo del firmante"
              required
              error={state.fieldErrors?.signerName}
            >
              <Input name="signerName" defaultValue={defaults.signerName} required />
            </Field>

            <Field
              label="Cargo"
              required
              error={state.fieldErrors?.signerTitle}
              hint="El cargo con el que representas a la empresa."
            >
              <Input
                name="signerTitle"
                defaultValue={defaults.signerTitle}
                placeholder="Administrador único / Apoderado legal"
                required
              />
            </Field>

            <Field
              label="Razón social que se obliga"
              required
              error={state.fieldErrors?.workshopLegalName}
            >
              <Input name="workshopLegalName" defaultValue={defaults.workshopLegalName} required />
            </Field>

            <Field
              label="RFC"
              required
              error={state.fieldErrors?.workshopRfc}
              hint="Identifica de forma inequívoca a la persona moral obligada."
            >
              <Input
                name="workshopRfc"
                defaultValue={defaults.workshopRfc}
                className="font-mono uppercase"
                required
              />
            </Field>

            <div className="space-y-3 rounded-md border border-steel-200 bg-steel-50 p-3">
              <label className="flex items-start gap-2 text-sm text-steel-800">
                <Checkbox name="confirmAuthority" className="mt-0.5" />
                <span>
                  Declaro que cuento con facultades vigentes para obligar a la empresa señalada.
                </span>
              </label>
              {state.fieldErrors?.confirmAuthority && (
                <p className="text-xs font-medium text-red-700">
                  {state.fieldErrors.confirmAuthority}
                </p>
              )}

              <label className="flex items-start gap-2 text-sm text-steel-800">
                <Checkbox name="acceptTerms" className="mt-0.5" />
                <span>
                  He leído el texto completo y acepto obligarme en sus términos. Reconozco que esta
                  aceptación electrónica tiene el mismo valor que mi firma autógrafa.
                </span>
              </label>
              {state.fieldErrors?.acceptTerms && (
                <p className="text-xs font-medium text-red-700">{state.fieldErrors.acceptTerms}</p>
              )}
            </div>

            <Button
              type="submit"
              variant="accent"
              className="w-full"
              disabled={pending || !scrolled}
            >
              {pending ? "Registrando firma…" : "Firmar y acceder al material"}
            </Button>

            {!scrolled && (
              <p className="text-center text-xs text-amber-700">
                Lee el convenio hasta el final para habilitar la firma.
              </p>
            )}

            <p className="text-xs text-steel-500">
              Al firmar se registran fecha y hora, tu dirección IP, tu navegador y la huella
              SHA-256 del texto exacto que aceptaste. Esa constancia es la prueba de la celebración
              del convenio.
            </p>
          </CardBody>
        </Card>
      </aside>
    </form>
  );
}
