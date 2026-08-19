import { Badge, LinkButton, LockIcon, ShieldIcon } from "@/components/ui";
import { formatDate, formatDateTime } from "@/lib/format";
import { EXPORT_REGIME_LABEL, type ExportRegime } from "@/lib/enums";
import type { NdaGate } from "@/lib/nda";

/**
 * Aviso de confidencialidad. Se muestra SIEMPRE que la solicitud exija NDA,
 * este o no firmado: que el proyecto es confidencial nunca es un secreto, y el
 * taller debe poder decidir con esa informacion antes de invertir tiempo.
 */
export function NdaGatePanel({
  folio,
  gate,
  termMonths,
  exportRegime,
  exportNotes,
  extraClauses,
  disclosingName,
  canSign,
  blockedReason,
}: {
  folio: string;
  gate: NdaGate;
  termMonths: number | null;
  exportRegime: string;
  exportNotes: string | null;
  extraClauses: string | null;
  disclosingName: string;
  canSign: boolean;
  blockedReason?: string;
}) {
  if (!gate.required) return null;

  if (gate.granted && gate.reason === "FIRMADO") {
    return (
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <ShieldIcon className="size-5 text-emerald-700" />
          <h2 className="font-semibold text-emerald-900">Convenio de confidencialidad firmado</h2>
          <Badge tone="green">Acceso concedido</Badge>
        </div>
        <p className="mt-2 text-sm text-emerald-900">
          Firmaste el {formatDateTime(gate.acceptedAt)}. Tu obligación de confidencialidad frente a{" "}
          <strong>{disclosingName}</strong>
          {gate.expiresAt ? ` corre hasta el ${formatDate(gate.expiresAt)}` : ""} y, tratándose de
          secreto industrial, subsiste mientras la información conserve ese carácter.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <LinkButton href={`/nda/${folio}`} variant="outline" size="sm">
            Ver el convenio que firmaste
          </LinkButton>
        </div>
      </div>
    );
  }

  const expired = gate.reason === "VENCIDO";
  const revoked = gate.reason === "REVOCADO";

  return (
    <div className="confidencial-stripe rounded-lg border-2 border-amber-400 bg-amber-50 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <LockIcon className="size-5 text-amber-700" />
        <h2 className="font-semibold text-amber-900">
          {expired
            ? "Tu NDA para este proyecto venció"
            : revoked
              ? "Tu acceso a este proyecto fue revocado"
              : "Este proyecto está protegido por un convenio de confidencialidad"}
        </h2>
      </div>

      <p className="mt-2 max-w-3xl text-sm text-amber-950">
        {disclosingName} clasificó la información técnica de este proyecto como confidencial. Los
        planos, modelos, tolerancias, partidas marcadas y archivos adjuntos{" "}
        <strong>no se muestran</strong> hasta que un representante con facultades acepte el
        convenio a nombre de tu taller.
      </p>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
        <div className="rounded border border-amber-300 bg-white/70 p-3">
          <dt className="text-xs uppercase tracking-wide text-amber-800">Vigencia de la obligación</dt>
          <dd className="mt-0.5 font-medium text-amber-950">
            {termMonths ? `${termMonths} meses` : "Según plantilla"}
          </dd>
        </div>
        <div className="rounded border border-amber-300 bg-white/70 p-3">
          <dt className="text-xs uppercase tracking-wide text-amber-800">Control de exportación</dt>
          <dd className="mt-0.5 font-medium text-amber-950">
            {EXPORT_REGIME_LABEL[exportRegime as ExportRegime] ?? exportRegime}
          </dd>
        </div>
        <div className="rounded border border-amber-300 bg-white/70 p-3">
          <dt className="text-xs uppercase tracking-wide text-amber-800">Cláusulas adicionales</dt>
          <dd className="mt-0.5 font-medium text-amber-950">
            {extraClauses ? "Sí, revísalas antes de firmar" : "Ninguna"}
          </dd>
        </div>
      </dl>

      {exportRegime !== "NONE" && (
        <div className="mt-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          <p className="font-semibold">Advertencia de control de exportación</p>
          <p className="mt-1">
            Los datos técnicos de este proyecto pueden estar sujetos a{" "}
            {exportRegime === "ITAR" ? "ITAR (22 C.F.R. 120-130)" : "EAR (15 C.F.R. 730-774)"} de
            Estados Unidos. Esas reglas siguen a la información aunque el taller esté en México: no
            puedes compartirla ni subcontratar sin autorización escrita. Si no estás seguro de poder
            cumplir, no firmes.
          </p>
          {exportNotes && <p className="mt-2 italic">{exportNotes}</p>}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {canSign ? (
          <LinkButton href={`/nda/${folio}`} variant="accent">
            Leer y firmar el NDA
          </LinkButton>
        ) : (
          <p className="rounded border border-amber-300 bg-white px-3 py-2 text-sm text-amber-900">
            {blockedReason ?? "Tu taller debe estar verificado para firmar el NDA."}
          </p>
        )}
        <a
          href="/legal/confidencialidad"
          className="text-sm font-medium text-amber-900 underline underline-offset-4"
        >
          ¿Qué implica firmar? Fundamento legal
        </a>
      </div>
    </div>
  );
}
