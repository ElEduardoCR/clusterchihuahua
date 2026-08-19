import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { resolveRfqAccess } from "@/lib/access";
import { logAssetAccess } from "@/lib/nda";
import { audit } from "@/lib/audit";
import { storage } from "@/lib/storage";

/**
 * Única puerta de salida de los archivos. Nada se sirve como estático: cada
 * descarga pasa por aquí, se comprueba el NDA y se registra quién bajó qué.
 * Un intento sin convenio vigente también queda en bitácora.
 */
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;

  const user = await getCurrentUser();
  if (!user?.workshopId) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const attachment = await prisma.attachment.findUnique({
    where: { id },
    include: { rfq: true },
  });
  if (!attachment) return NextResponse.json({ error: "Archivo no encontrado" }, { status: 404 });

  const access = await resolveRfqAccess(attachment.rfq, user);

  if (access.level === "NONE") {
    return NextResponse.json({ error: "Sin acceso" }, { status: 404 });
  }

  const needsNda = attachment.confidentiality === "NDA_PROTECTED";
  if (needsNda && access.level !== "CONFIDENTIAL") {
    await logAssetAccess({
      rfqId: attachment.rfqId,
      attachmentId: attachment.id,
      userId: user.id,
      workshopId: user.workshopId,
      action: "DENIED_NO_NDA",
    });
    return NextResponse.json(
      { error: "Debes firmar el convenio de confidencialidad para descargar este archivo." },
      { status: 403 },
    );
  }

  let file: Buffer;
  try {
    file = await storage().get(attachment.storagePath);
  } catch {
    return NextResponse.json({ error: "El archivo no está disponible" }, { status: 410 });
  }

  await logAssetAccess({
    rfqId: attachment.rfqId,
    attachmentId: attachment.id,
    userId: user.id,
    workshopId: user.workshopId,
    action: "DOWNLOAD",
  });

  await audit({
    actorUserId: user.id,
    actorWorkshopId: user.workshopId,
    action: "attachment.downloaded",
    entityType: "Attachment",
    entityId: attachment.id,
    metadata: {
      folio: attachment.rfq.folio,
      filename: attachment.filename,
      sha256: attachment.sha256,
      confidentiality: attachment.confidentiality,
    },
  });

  const headers = new Headers({
    "Content-Type": attachment.mimeType,
    "Content-Length": String(file.byteLength),
    "Content-Disposition": `attachment; filename="${encodeURIComponent(attachment.filename)}"`,
    // Material confidencial: nunca en caché de intermediarios ni del navegador.
    "Cache-Control": "private, no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
  });
  if (needsNda) {
    headers.set("X-Confidencial", `NDA ${attachment.rfq.folio} - ${user.workshop?.legalName ?? ""}`);
  }

  return new NextResponse(new Uint8Array(file), { headers });
}
