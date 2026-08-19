import "server-only";
import { prisma } from "@/lib/prisma";
import { sha256, evidenceSeal } from "@/lib/crypto";
import { requestContext } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { formatMoney } from "@/lib/format";

/**
 * NUCLEO DE CONFIDENCIALIDAD
 *
 * Reglas que implementa este modulo (fundamento en docs/LEGAL.md):
 *
 *  1. La existencia del NDA SIEMPRE es publica. Un taller debe poder saber,
 *     antes de invertir tiempo, que el proyecto exige confidencialidad, cual es
 *     la vigencia de la obligacion y si hay control de exportacion.
 *  2. El texto integro del NDA se muestra COMPLETO antes de aceptar. Un
 *     clickwrap solo es exigible si el aceptante tuvo oportunidad real de leerlo
 *     (art. 1803 CCF: consentimiento expreso por medios electronicos).
 *  3. Se guarda el texto renderizado, no la plantilla. Es lo unico que permite
 *     reproducir el acuerdo exacto que se firmo.
 *  4. Se sella con SHA-256 y se encadena la evidencia del acto de firma
 *     (art. 89 bis y 90 del Codigo de Comercio: valor probatorio y atribucion).
 *  5. Sin firma vigente no se entrega NI UN BYTE del material protegido, y cada
 *     intento denegado tambien queda registrado.
 */

export const NDA_PLACEHOLDERS = [
  "{{PARTE_REVELADORA}}",
  "{{RFC_REVELADORA}}",
  "{{PARTE_RECEPTORA}}",
  "{{RFC_RECEPTORA}}",
  "{{FIRMANTE}}",
  "{{CARGO_FIRMANTE}}",
  "{{FOLIO}}",
  "{{OBJETO}}",
  "{{FECHA}}",
  "{{VIGENCIA_MESES}}",
  "{{LEY_APLICABLE}}",
  "{{JURISDICCION}}",
  "{{PENA_CONVENCIONAL}}",
  "{{CLAUSULAS_ADICIONALES}}",
  "{{CONTROL_EXPORTACION}}",
] as const;

export type NdaRenderContext = {
  disclosingLegalName: string;
  disclosingRfc: string | null;
  receivingLegalName: string;
  receivingRfc: string | null;
  signerName: string;
  signerTitle: string;
  folio: string;
  subject: string;
  termMonths: number;
  governingLaw: string;
  jurisdiction: string;
  penaltyCents: number | null;
  extraClauses: string | null;
  exportControlRegime: string;
  exportControlNotes: string | null;
  date?: Date;
};

function exportControlClause(regime: string, notes: string | null): string {
  if (regime === "NONE") {
    return "La Parte Reveladora manifiesta que la Información Confidencial objeto de este Convenio no se encuentra sujeta a regímenes de control de exportación de terceros Estados.";
  }
  const base =
    regime === "ITAR"
      ? "La Parte Reveladora manifiesta que la Información Confidencial constituye o puede constituir *technical data* sujeta al International Traffic in Arms Regulations (ITAR, 22 C.F.R. §§ 120-130) de los Estados Unidos de América."
      : regime === "EAR"
        ? "La Parte Reveladora manifiesta que la Información Confidencial puede constituir tecnología o software sujeto al Export Administration Regulations (EAR, 15 C.F.R. §§ 730-774) de los Estados Unidos de América."
        : "La Parte Reveladora no ha determinado aún si la Información Confidencial se encuentra sujeta a regímenes de control de exportación de terceros Estados.";
  return `${base} En consecuencia, la Parte Receptora se obliga a: (i) no transferir, exhibir ni poner a disposición la Información Confidencial a persona alguna sin la autorización previa y por escrito de la Parte Reveladora; (ii) abstenerse de subcontratar total o parcialmente los trabajos sin dicha autorización; y (iii) informar de inmediato a la Parte Reveladora cualquier acceso no autorizado. Las Partes reconocen que el cumplimiento de dichos regímenes es responsabilidad exclusiva de las Partes y no del operador de la plataforma.${
    notes ? `\n\nNotas de la Parte Reveladora: ${notes}` : ""
  }`;
}

/** Sustituye los marcadores de la plantilla por los datos reales de las partes. */
export function renderNda(body: string, ctx: NdaRenderContext): { text: string; hash: string } {
  const date = ctx.date ?? new Date();
  const values: Record<string, string> = {
    "{{PARTE_REVELADORA}}": ctx.disclosingLegalName,
    "{{RFC_REVELADORA}}": ctx.disclosingRfc ?? "No proporcionado",
    "{{PARTE_RECEPTORA}}": ctx.receivingLegalName,
    "{{RFC_RECEPTORA}}": ctx.receivingRfc ?? "No proporcionado",
    "{{FIRMANTE}}": ctx.signerName,
    "{{CARGO_FIRMANTE}}": ctx.signerTitle,
    "{{FOLIO}}": ctx.folio,
    "{{OBJETO}}": ctx.subject,
    "{{FECHA}}": new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(date),
    "{{VIGENCIA_MESES}}": String(ctx.termMonths),
    "{{LEY_APLICABLE}}": ctx.governingLaw,
    "{{JURISDICCION}}": ctx.jurisdiction,
    "{{PENA_CONVENCIONAL}}": ctx.penaltyCents
      ? formatMoney(ctx.penaltyCents)
      : "el monto de los daños y perjuicios efectivamente causados",
    "{{CLAUSULAS_ADICIONALES}}": ctx.extraClauses?.trim()
      ? ctx.extraClauses.trim()
      : "No se pactan cláusulas adicionales.",
    "{{CONTROL_EXPORTACION}}": exportControlClause(ctx.exportControlRegime, ctx.exportControlNotes),
  };

  let text = body;
  for (const [key, value] of Object.entries(values)) {
    text = text.split(key).join(value);
  }
  return { text, hash: sha256(text) };
}

export type NdaGate =
  | { required: false; granted: true; reason: "SIN_NDA" }
  | { required: true; granted: true; reason: "FIRMADO"; acceptanceId: string; acceptedAt: Date; expiresAt: Date | null }
  | { required: true; granted: false; reason: "PENDIENTE" | "VENCIDO" | "REVOCADO" };

/**
 * Estado del NDA de un taller frente a una solicitud. Es la unica funcion que
 * debe consultarse para decidir si se entrega material protegido.
 */
export async function ndaGate(rfqId: string, workshopId: string): Promise<NdaGate> {
  const rfq = await prisma.rfq.findUnique({
    where: { id: rfqId },
    select: { requiresNda: true, buyerWorkshopId: true },
  });
  if (!rfq) return { required: true, granted: false, reason: "PENDIENTE" };

  // El taller que publica es la Parte Reveladora: no firma su propio NDA.
  if (rfq.buyerWorkshopId === workshopId) {
    return { required: false, granted: true, reason: "SIN_NDA" };
  }
  if (!rfq.requiresNda) return { required: false, granted: true, reason: "SIN_NDA" };

  const acceptance = await prisma.ndaAcceptance.findUnique({
    where: { rfqId_workshopId: { rfqId, workshopId } },
    select: { id: true, acceptedAt: true, expiresAt: true, revokedAt: true },
  });

  if (!acceptance) return { required: true, granted: false, reason: "PENDIENTE" };
  if (acceptance.revokedAt) return { required: true, granted: false, reason: "REVOCADO" };
  if (acceptance.expiresAt && acceptance.expiresAt < new Date()) {
    return { required: true, granted: false, reason: "VENCIDO" };
  }
  return {
    required: true,
    granted: true,
    reason: "FIRMADO",
    acceptanceId: acceptance.id,
    acceptedAt: acceptance.acceptedAt,
    expiresAt: acceptance.expiresAt,
  };
}

export class NdaError extends Error {}

/**
 * Registra la firma del NDA en una sola transaccion: aceptacion, eventos del
 * acto de firma y sello de evidencia. Idempotente por (rfq, taller).
 */
export async function signNda(params: {
  rfqId: string;
  workshopId: string;
  userId: string;
  signerName: string;
  signerTitle: string;
  signerEmail: string;
  workshopLegalName: string;
  workshopRfc: string | null;
  scrolledToEnd: boolean;
}): Promise<{ acceptanceId: string; documentHash: string }> {
  const { ipAddress, userAgent } = await requestContext();

  const rfq = await prisma.rfq.findUnique({
    where: { id: params.rfqId },
    include: { buyerWorkshop: true, ndaTemplate: true },
  });
  if (!rfq) throw new NdaError("La solicitud no existe.");
  if (!rfq.requiresNda) throw new NdaError("Esta solicitud no requiere NDA.");
  if (!rfq.ndaTemplate) throw new NdaError("La solicitud no tiene una plantilla de NDA asociada.");
  if (rfq.buyerWorkshopId === params.workshopId) {
    throw new NdaError("El taller que publica la solicitud es la parte reveladora y no firma el NDA.");
  }

  const existing = await prisma.ndaAcceptance.findUnique({
    where: { rfqId_workshopId: { rfqId: params.rfqId, workshopId: params.workshopId } },
  });
  if (existing && !existing.revokedAt) {
    return { acceptanceId: existing.id, documentHash: existing.documentHash };
  }

  const termMonths = rfq.ndaTermMonths ?? rfq.ndaTemplate.defaultTermMonths;
  const acceptedAt = new Date();
  const expiresAt = new Date(acceptedAt);
  expiresAt.setMonth(expiresAt.getMonth() + termMonths);

  const { text, hash } = renderNda(rfq.ndaTemplate.bodyMarkdown, {
    disclosingLegalName: rfq.buyerWorkshop.legalName,
    disclosingRfc: rfq.buyerWorkshop.rfc,
    receivingLegalName: params.workshopLegalName,
    receivingRfc: params.workshopRfc,
    signerName: params.signerName,
    signerTitle: params.signerTitle,
    folio: rfq.folio,
    subject: rfq.title,
    termMonths,
    governingLaw: rfq.ndaTemplate.governingLaw,
    jurisdiction: rfq.ndaTemplate.jurisdiction,
    penaltyCents: rfq.ndaTemplate.penaltyCents,
    extraClauses: rfq.ndaExtraClauses,
    exportControlRegime: rfq.exportControlRegime,
    exportControlNotes: rfq.exportControlNotes,
    date: acceptedAt,
  });

  const eventTypes = [
    "TERMS_DISPLAYED",
    ...(params.scrolledToEnd ? ["SCROLLED_TO_END"] : []),
    "IDENTITY_CONFIRMED",
    "CHECKBOX_CHECKED",
    "SUBMITTED",
  ];

  const acceptance = await prisma.$transaction(async (tx) => {
    const created = await tx.ndaAcceptance.create({
      data: {
        rfqId: params.rfqId,
        workshopId: params.workshopId,
        userId: params.userId,
        templateId: rfq.ndaTemplateId!,
        signerName: params.signerName,
        signerTitle: params.signerTitle,
        signerEmail: params.signerEmail,
        workshopLegalName: params.workshopLegalName,
        workshopRfc: params.workshopRfc,
        renderedText: text,
        documentHash: hash,
        method: "CLICKWRAP",
        acceptedAt,
        expiresAt,
        ipAddress,
        userAgent,
        events: {
          create: eventTypes.map((type) => ({ type, ipAddress, userAgent, createdAt: acceptedAt })),
        },
      },
      include: { events: true },
    });

    const seal = evidenceSeal({
      documentHash: hash,
      acceptedAt,
      signerEmail: params.signerEmail,
      workshopId: params.workshopId,
      events: created.events.map((e) => ({ type: e.type, createdAt: e.createdAt })),
    });

    await tx.ndaAcceptance.update({ where: { id: created.id }, data: { evidenceHash: seal } });

    await tx.rfqInvitation.updateMany({
      where: { rfqId: params.rfqId, workshopId: params.workshopId },
      data: { status: "NDA_SIGNED", respondedAt: acceptedAt },
    });

    return created;
  });

  await audit({
    actorUserId: params.userId,
    actorWorkshopId: params.workshopId,
    action: "nda.signed",
    entityType: "Rfq",
    entityId: params.rfqId,
    metadata: {
      acceptanceId: acceptance.id,
      documentHash: hash,
      templateId: rfq.ndaTemplateId,
      termMonths,
      signer: params.signerName,
    },
  });

  // Aviso a la parte reveladora: debe saber quien accedio a su informacion.
  const buyerUsers = await prisma.user.findMany({
    where: { workshopId: rfq.buyerWorkshopId, isActive: true },
    select: { id: true },
  });
  if (buyerUsers.length > 0) {
    await prisma.notification.createMany({
      data: buyerUsers.map((u) => ({
        userId: u.id,
        type: "NDA_SIGNED",
        title: `${params.workshopLegalName} firmó el NDA de ${rfq.folio}`,
        body: `Firmó ${params.signerName} (${params.signerTitle}). Ya tiene acceso al material confidencial.`,
        link: `/solicitudes/${rfq.folio}`,
      })),
    });
  }

  return { acceptanceId: acceptance.id, documentHash: hash };
}

/** Registra el acceso (o el intento denegado) a material confidencial. */
export async function logAssetAccess(params: {
  rfqId: string;
  attachmentId?: string | null;
  userId: string;
  workshopId: string;
  action: "VIEW_DETAILS" | "DOWNLOAD" | "PREVIEW" | "DENIED_NO_NDA";
}): Promise<void> {
  const { ipAddress, userAgent } = await requestContext();
  await prisma.assetAccessLog.create({
    data: {
      rfqId: params.rfqId,
      attachmentId: params.attachmentId ?? null,
      userId: params.userId,
      workshopId: params.workshopId,
      action: params.action,
      ipAddress,
      userAgent,
    },
  });
}
