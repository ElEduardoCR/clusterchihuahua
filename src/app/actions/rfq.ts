"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkshopUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { rfqSchema } from "@/lib/validation";
import { storage, MAX_UPLOAD_BYTES, ALLOWED_MIME } from "@/lib/storage";
import type { ActionState } from "@/app/actions/auth";

function zodErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "_");
    out[key] ??= issue.message;
  }
  return out;
}

async function nextFolio(kind: string): Promise<string> {
  const prefix = kind === "TENDER" ? "LIC" : "RFQ";
  const year = new Date().getFullYear();
  const last = await prisma.rfq.findFirst({
    where: { folio: { startsWith: `${prefix}-${year}-` } },
    orderBy: { folio: "desc" },
    select: { folio: true },
  });
  const n = last ? Number(last.folio.split("-")[2]) + 1 : 1;
  return `${prefix}-${year}-${String(n).padStart(4, "0")}`;
}

function parseDate(value: FormDataEntryValue | null): Date | null {
  const s = String(value ?? "").trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function createRfqAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireWorkshopUser();

  if (user.workshop?.status !== "VERIFIED") {
    return {
      error:
        "Tu taller debe estar verificado por la coordinación del clúster para publicar solicitudes.",
    };
  }

  const kind = String(formData.get("kind") ?? "DIRECT");
  const parsed = rfqSchema.safeParse({
    kind,
    visibility: String(formData.get("visibility") ?? (kind === "TENDER" ? "PUBLIC" : "PRIVATE")),
    title: formData.get("title"),
    publicSummary: formData.get("publicSummary"),
    privateDetails: formData.get("privateDetails"),
    processType: formData.get("processType"),
    quantity: formData.get("quantity") || undefined,
    unit: formData.get("unit") || "pza",
    deliveryCity: formData.get("deliveryCity"),
    incoterm: formData.get("incoterm"),
    closesAt: formData.get("closesAt"),
    requiredDeliveryAt: formData.get("requiredDeliveryAt"),
    capabilityIds: formData.getAll("capabilityIds").map(String),
    invitedWorkshopIds: formData.getAll("invitedWorkshopIds").map(String),
    requiresNda: formData.get("requiresNda") === "on",
    ndaTemplateId: formData.get("ndaTemplateId"),
    ndaTermMonths: formData.get("ndaTermMonths") || 36,
    ndaExtraClauses: formData.get("ndaExtraClauses"),
    exportControlRegime: String(formData.get("exportControlRegime") ?? "NONE"),
    exportControlNotes: formData.get("exportControlNotes"),
  });

  if (!parsed.success) return { fieldErrors: zodErrors(parsed.error.issues) };
  const d = parsed.data;

  // Las partidas llegan como arreglos paralelos desde el formulario dinámico.
  const descriptions = formData.getAll("itemDescription").map(String);
  const quantities = formData.getAll("itemQuantity").map(String);
  const materials = formData.getAll("itemMaterial").map(String);
  const processes = formData.getAll("itemProcess").map(String);
  const confidentials = formData.getAll("itemConfidential").map(String);

  const items = descriptions
    .map((description, i) => ({
      lineNumber: i + 1,
      description: description.trim(),
      quantity: Math.max(1, Number(quantities[i] ?? 1) || 1),
      unit: d.unit || "pza",
      material: materials[i]?.trim() || null,
      process: processes[i]?.trim() || null,
      isConfidential: confidentials[i] === "on" || d.requiresNda,
    }))
    .filter((it) => it.description.length > 1);

  if (items.length === 0) {
    return { fieldErrors: { itemDescription: "Agrega al menos una partida." } };
  }

  const folio = await nextFolio(d.kind);
  const closesAt = parseDate(formData.get("closesAt"));
  const visibility = d.kind === "DIRECT" ? "PRIVATE" : d.visibility;

  const rfq = await prisma.rfq.create({
    data: {
      folio,
      kind: d.kind,
      visibility,
      status: "PUBLISHED",
      buyerWorkshopId: user.workshopId,
      createdById: user.id,
      title: d.title,
      publicSummary: d.publicSummary,
      privateDetails: d.privateDetails || null,
      processType: d.processType || null,
      quantity: typeof d.quantity === "number" ? d.quantity : null,
      unit: d.unit || "pza",
      deliveryCity: d.deliveryCity || null,
      deliveryState: "Chihuahua",
      incoterm: d.incoterm || null,
      publishedAt: new Date(),
      closesAt,
      requiredDeliveryAt: parseDate(formData.get("requiredDeliveryAt")),
      requiresNda: d.requiresNda,
      ndaTemplateId: d.requiresNda ? d.ndaTemplateId || null : null,
      ndaTermMonths: d.requiresNda ? d.ndaTermMonths : null,
      ndaExtraClauses: d.requiresNda ? d.ndaExtraClauses || null : null,
      exportControlRegime: d.exportControlRegime,
      exportControlNotes: d.exportControlNotes || null,
      items: { create: items },
      capabilities: { create: d.capabilityIds.map((id) => ({ capabilityId: id })) },
      invitations: {
        create: d.invitedWorkshopIds
          .filter((id) => id !== user.workshopId)
          .map((workshopId) => ({
            workshopId,
            invitedById: user.id,
            status: d.requiresNda ? "NDA_REQUIRED" : "PENDING",
          })),
      },
    },
  });

  // Adjuntos: por defecto NDA_PROTECTED cuando la solicitud exige NDA.
  const files = formData.getAll("attachments").filter((f): f is File => f instanceof File && f.size > 0);
  for (const file of files) {
    if (file.size > MAX_UPLOAD_BYTES) continue;
    if (file.type && !ALLOWED_MIME.has(file.type)) continue;
    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await storage().put(buffer, file.name, `rfq/${rfq.id}`);
    await prisma.attachment.create({
      data: {
        rfqId: rfq.id,
        uploadedById: user.id,
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: stored.sizeBytes,
        storagePath: stored.storagePath,
        sha256: stored.sha256,
        confidentiality: d.requiresNda ? "NDA_PROTECTED" : "PUBLIC",
        isExportControlled: d.exportControlRegime !== "NONE",
      },
    });
  }

  await audit({
    actorUserId: user.id,
    actorWorkshopId: user.workshopId,
    action: d.kind === "TENDER" ? "tender.published" : "rfq.published",
    entityType: "Rfq",
    entityId: rfq.id,
    metadata: {
      folio,
      requiresNda: d.requiresNda,
      exportControlRegime: d.exportControlRegime,
      invited: d.invitedWorkshopIds.length,
      attachments: files.length,
    },
  });

  // Aviso a invitados; en licitaciones públicas se avisa a todo taller verificado.
  const audience = await prisma.user.findMany({
    where: {
      isActive: true,
      workshopId:
        visibility === "PUBLIC"
          ? { not: user.workshopId }
          : { in: d.invitedWorkshopIds.filter((id) => id !== user.workshopId) },
      workshop: { status: "VERIFIED" },
    },
    select: { id: true },
  });
  if (audience.length > 0) {
    await prisma.notification.createMany({
      data: audience.map((u) => ({
        userId: u.id,
        type: d.kind === "TENDER" ? "NEW_TENDER" : "INVITATION",
        title:
          d.kind === "TENDER"
            ? `Nueva licitación: ${d.title}`
            : `${user.workshop?.tradeName} te pidió una cotización`,
        body: d.requiresNda ? "Requiere firma de NDA para ver el detalle." : d.publicSummary.slice(0, 140),
        link: `/${d.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${folio}`,
      })),
    });
  }

  revalidatePath("/licitaciones");
  revalidatePath("/solicitudes");
  redirect(`/${d.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${folio}`);
}

async function ownedRfq(folio: string, workshopId: string) {
  const rfq = await prisma.rfq.findUnique({ where: { folio } });
  if (!rfq || rfq.buyerWorkshopId !== workshopId) {
    throw new Error("No tienes permiso sobre esta solicitud.");
  }
  return rfq;
}

export async function closeRfqAction(formData: FormData): Promise<void> {
  const user = await requireWorkshopUser();
  const folio = String(formData.get("folio"));
  const rfq = await ownedRfq(folio, user.workshopId);

  await prisma.rfq.update({ where: { id: rfq.id }, data: { status: "UNDER_REVIEW" } });
  await audit({
    actorUserId: user.id,
    actorWorkshopId: user.workshopId,
    action: "rfq.closed",
    entityType: "Rfq",
    entityId: rfq.id,
    metadata: { folio },
  });
  revalidatePath(`/${rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${folio}`);
}

export async function awardQuoteAction(formData: FormData): Promise<void> {
  const user = await requireWorkshopUser();
  const folio = String(formData.get("folio"));
  const quoteId = String(formData.get("quoteId"));
  const rfq = await ownedRfq(folio, user.workshopId);

  const quote = await prisma.quote.findUnique({
    where: { id: quoteId },
    include: { workshop: true, createdBy: true },
  });
  if (!quote || quote.rfqId !== rfq.id) throw new Error("La cotización no corresponde a esta solicitud.");

  await prisma.$transaction([
    prisma.quote.updateMany({
      where: { rfqId: rfq.id, id: { not: quoteId }, status: { in: ["SUBMITTED", "SHORTLISTED"] } },
      data: { status: "REJECTED" },
    }),
    prisma.quote.update({ where: { id: quoteId }, data: { status: "AWARDED" } }),
    prisma.rfq.update({
      where: { id: rfq.id },
      data: { status: "AWARDED", awardedAt: new Date(), awardedQuoteId: quoteId },
    }),
  ]);

  const bidders = await prisma.user.findMany({
    where: { workshop: { quotes: { some: { rfqId: rfq.id } } }, isActive: true },
    select: { id: true, workshopId: true },
  });
  await prisma.notification.createMany({
    data: bidders.map((u) => ({
      userId: u.id,
      type: "AWARDED",
      title:
        u.workshopId === quote.workshopId
          ? `Ganaste la adjudicación de ${folio}`
          : `${folio} fue adjudicada a otro taller`,
      link: `/${rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${folio}`,
    })),
  });

  await audit({
    actorUserId: user.id,
    actorWorkshopId: user.workshopId,
    action: "rfq.awarded",
    entityType: "Rfq",
    entityId: rfq.id,
    metadata: { folio, quoteId, awardedTo: quote.workshop.legalName, totalCents: quote.totalCents },
  });
  revalidatePath(`/${rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${folio}`);
}

export async function askQuestionAction(formData: FormData): Promise<void> {
  const user = await requireWorkshopUser();
  const folio = String(formData.get("folio"));
  const question = String(formData.get("question") ?? "").trim();
  if (question.length < 5) return;

  const rfq = await prisma.rfq.findUniqueOrThrow({ where: { folio } });
  if (rfq.buyerWorkshopId === user.workshopId) return;

  await prisma.rfqQuestion.create({
    data: { rfqId: rfq.id, askedByWorkshopId: user.workshopId, question, isPublic: true },
  });

  const buyers = await prisma.user.findMany({
    where: { workshopId: rfq.buyerWorkshopId, isActive: true },
    select: { id: true },
  });
  await prisma.notification.createMany({
    data: buyers.map((u) => ({
      userId: u.id,
      type: "QUESTION",
      title: `Nueva pregunta en ${folio}`,
      body: question.slice(0, 140),
      link: `/${rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${folio}`,
    })),
  });

  revalidatePath(`/${rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${folio}`);
}

export async function answerQuestionAction(formData: FormData): Promise<void> {
  const user = await requireWorkshopUser();
  const questionId = String(formData.get("questionId"));
  const answer = String(formData.get("answer") ?? "").trim();
  if (answer.length < 2) return;

  const q = await prisma.rfqQuestion.findUniqueOrThrow({
    where: { id: questionId },
    include: { rfq: true },
  });
  if (q.rfq.buyerWorkshopId !== user.workshopId) throw new Error("Sin permiso.");

  await prisma.rfqQuestion.update({
    where: { id: questionId },
    data: { answer, answeredAt: new Date() },
  });
  revalidatePath(`/${q.rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${q.rfq.folio}`);
}
