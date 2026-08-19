"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkshopUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { ndaGate } from "@/lib/nda";
import { quoteSchema } from "@/lib/validation";
import { pesosToCents } from "@/lib/format";
import type { ActionState } from "@/app/actions/auth";

async function nextQuoteFolio(): Promise<string> {
  const year = new Date().getFullYear();
  const last = await prisma.quote.findFirst({
    where: { folio: { startsWith: `COT-${year}-` } },
    orderBy: { folio: "desc" },
    select: { folio: true },
  });
  const n = last ? Number(last.folio.split("-")[2]) + 1 : 1;
  return `COT-${year}-${String(n).padStart(4, "0")}`;
}

export async function submitQuoteAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireWorkshopUser();
  const folio = String(formData.get("folio"));

  const rfq = await prisma.rfq.findUnique({ where: { folio }, include: { items: true } });
  if (!rfq) return { error: "La solicitud no existe." };
  if (rfq.buyerWorkshopId === user.workshopId) {
    return { error: "No puedes cotizar tu propia solicitud." };
  }
  if (rfq.status !== "PUBLISHED") return { error: "Esta solicitud ya no recibe cotizaciones." };
  if (rfq.closesAt && rfq.closesAt < new Date()) {
    return { error: "El plazo para cotizar ya venció." };
  }

  // Barrera dura: sin NDA vigente no se acepta la propuesta.
  const gate = await ndaGate(rfq.id, user.workshopId);
  if (!gate.granted) {
    return { error: "Debes firmar el NDA antes de enviar una cotización." };
  }

  const parsed = quoteSchema.safeParse({
    totalCents: pesosToCents(String(formData.get("total") ?? "0")),
    leadTimeDays: formData.get("leadTimeDays"),
    validUntil: formData.get("validUntil"),
    paymentTerms: formData.get("paymentTerms"),
    incoterm: formData.get("incoterm"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0] ?? "_")] ??= issue.message;
    }
    return { fieldErrors };
  }
  const d = parsed.data;
  if (d.totalCents <= 0) return { fieldErrors: { total: "Ingresa el monto total de tu propuesta." } };

  const existing = await prisma.quote.findUnique({
    where: { rfqId_workshopId: { rfqId: rfq.id, workshopId: user.workshopId } },
  });

  const data = {
    status: "SUBMITTED",
    totalCents: d.totalCents,
    leadTimeDays: d.leadTimeDays,
    validUntil: d.validUntil ? new Date(d.validUntil) : null,
    paymentTerms: d.paymentTerms || null,
    incoterm: d.incoterm || null,
    notes: d.notes || null,
    submittedAt: new Date(),
  };

  const quote = existing
    ? await prisma.quote.update({ where: { id: existing.id }, data })
    : await prisma.quote.create({
        data: {
          ...data,
          folio: await nextQuoteFolio(),
          rfqId: rfq.id,
          workshopId: user.workshopId,
          createdById: user.id,
        },
      });

  await prisma.rfqInvitation.updateMany({
    where: { rfqId: rfq.id, workshopId: user.workshopId },
    data: { status: "QUOTED", respondedAt: new Date() },
  });

  const buyers = await prisma.user.findMany({
    where: { workshopId: rfq.buyerWorkshopId, isActive: true },
    select: { id: true },
  });
  await prisma.notification.createMany({
    data: buyers.map((u) => ({
      userId: u.id,
      type: "QUOTE_RECEIVED",
      title: `${user.workshop?.tradeName} cotizó ${folio}`,
      link: `/${rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${folio}`,
    })),
  });

  await audit({
    actorUserId: user.id,
    actorWorkshopId: user.workshopId,
    action: "quote.submitted",
    entityType: "Quote",
    entityId: quote.id,
    metadata: { folio, totalCents: d.totalCents, leadTimeDays: d.leadTimeDays },
  });

  const base = rfq.kind === "TENDER" ? "licitaciones" : "solicitudes";
  revalidatePath(`/${base}/${folio}`);
  redirect(`/${base}/${folio}?cotizacion=enviada`);
}

export async function withdrawQuoteAction(formData: FormData): Promise<void> {
  const user = await requireWorkshopUser();
  const quoteId = String(formData.get("quoteId"));
  const quote = await prisma.quote.findUniqueOrThrow({
    where: { id: quoteId },
    include: { rfq: true },
  });
  if (quote.workshopId !== user.workshopId) throw new Error("Sin permiso.");

  await prisma.quote.update({ where: { id: quoteId }, data: { status: "WITHDRAWN" } });
  await audit({
    actorUserId: user.id,
    actorWorkshopId: user.workshopId,
    action: "quote.withdrawn",
    entityType: "Quote",
    entityId: quoteId,
  });
  revalidatePath(
    `/${quote.rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${quote.rfq.folio}`,
  );
}
