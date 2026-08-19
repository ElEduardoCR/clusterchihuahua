import "server-only";
import { prisma } from "@/lib/prisma";
import { ndaGate, type NdaGate } from "@/lib/nda";
import type { CurrentUser } from "@/lib/auth";

/**
 * Visibilidad de una solicitud / licitacion. Tres niveles, en este orden:
 *
 *   NONE          no existe para este taller
 *   TEASER        ve titulo, resumen publico, proceso, plazo y el aviso de NDA
 *   CONFIDENTIAL  ve detalle tecnico, partidas confidenciales y adjuntos
 *
 * Decision deliberada: el administrador de la plataforma NO obtiene acceso
 * automatico al material confidencial. Solo ve metadatos y bitacoras. Reduce la
 * superficie de responsabilidad del operador frente al secreto industrial de
 * terceros (ver docs/LEGAL.md, seccion 5).
 */
export type AccessLevel = "NONE" | "TEASER" | "CONFIDENTIAL";

export type RfqAccess = {
  level: AccessLevel;
  isOwner: boolean;
  isInvited: boolean;
  canQuote: boolean;
  nda: NdaGate;
};

type RfqForAccess = {
  id: string;
  kind: string;
  visibility: string;
  status: string;
  buyerWorkshopId: string;
  requiresNda: boolean;
  closesAt: Date | null;
};

export async function resolveRfqAccess(
  rfq: RfqForAccess,
  user: CurrentUser | null,
): Promise<RfqAccess> {
  const noNda: NdaGate = { required: false, granted: true, reason: "SIN_NDA" };

  if (!user?.workshopId) {
    // Visitante sin taller: solo el escaparate de licitaciones abiertas.
    const visible = rfq.kind === "TENDER" && rfq.visibility === "PUBLIC" && rfq.status !== "DRAFT";
    return {
      level: visible ? "TEASER" : "NONE",
      isOwner: false,
      isInvited: false,
      canQuote: false,
      nda: noNda,
    };
  }

  const workshopId = user.workshopId;
  const isOwner = rfq.buyerWorkshopId === workshopId;

  if (isOwner) {
    return { level: "CONFIDENTIAL", isOwner: true, isInvited: false, canQuote: false, nda: noNda };
  }

  if (rfq.status === "DRAFT") {
    return { level: "NONE", isOwner: false, isInvited: false, canQuote: false, nda: noNda };
  }

  const invitation = await prisma.rfqInvitation.findUnique({
    where: { rfqId_workshopId: { rfqId: rfq.id, workshopId } },
    select: { id: true },
  });
  const isInvited = Boolean(invitation);

  const reachable =
    isInvited || (rfq.kind === "TENDER" && rfq.visibility === "PUBLIC");

  if (!reachable) {
    return { level: "NONE", isOwner: false, isInvited: false, canQuote: false, nda: noNda };
  }

  // Solo talleres verificados pueden llegar al material confidencial.
  if (user.workshop?.status !== "VERIFIED") {
    return { level: "TEASER", isOwner: false, isInvited, canQuote: false, nda: noNda };
  }

  const gate = await ndaGate(rfq.id, workshopId);
  const open =
    (rfq.status === "PUBLISHED" || rfq.status === "UNDER_REVIEW") &&
    (!rfq.closesAt || rfq.closesAt > new Date());

  return {
    level: gate.granted ? "CONFIDENTIAL" : "TEASER",
    isOwner: false,
    isInvited,
    canQuote: gate.granted && open && rfq.status === "PUBLISHED",
    nda: gate,
  };
}

/** Talleres del directorio visibles para el usuario actual. */
export function workshopDirectoryFilter(user: CurrentUser | null) {
  return user?.isPlatformAdmin ? {} : { status: "VERIFIED" as const };
}
