"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireWorkshopUser } from "@/lib/auth";
import { signNda, NdaError, logAssetAccess } from "@/lib/nda";
import { ndaSignSchema } from "@/lib/validation";
import type { ActionState } from "@/app/actions/auth";

/**
 * Firma del NDA. Todo lo que valida aqui existe por una razon probatoria:
 *  - `confirmAuthority` documenta que quien acepta declara tener facultades
 *    para obligar a la empresa (evita la defensa de "quien firmo no podia").
 *  - `scrolledToEnd` deja constancia de que el texto se recorrio completo.
 *  - el RFC se exige al firmar, no al registrarse, porque es lo que identifica
 *    de forma inequivoca a la persona moral obligada.
 */
export async function signNdaAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireWorkshopUser();
  const folio = String(formData.get("folio"));

  const parsed = ndaSignSchema.safeParse({
    signerName: formData.get("signerName"),
    signerTitle: formData.get("signerTitle"),
    workshopLegalName: formData.get("workshopLegalName"),
    workshopRfc: formData.get("workshopRfc"),
    scrolledToEnd: formData.get("scrolledToEnd") === "true",
    acceptTerms: formData.get("acceptTerms"),
    confirmAuthority: formData.get("confirmAuthority"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "_");
      fieldErrors[key] ??= issue.message;
    }
    return { fieldErrors };
  }

  const rfq = await prisma.rfq.findUnique({ where: { folio } });
  if (!rfq) return { error: "La solicitud no existe." };

  if (!parsed.data.workshopRfc && !user.workshop?.rfc) {
    return {
      fieldErrors: {
        workshopRfc: "El RFC es obligatorio para firmar: identifica a la persona moral que se obliga.",
      },
    };
  }

  try {
    await signNda({
      rfqId: rfq.id,
      workshopId: user.workshopId,
      userId: user.id,
      signerName: parsed.data.signerName,
      signerTitle: parsed.data.signerTitle,
      signerEmail: user.email,
      workshopLegalName: parsed.data.workshopLegalName,
      workshopRfc: parsed.data.workshopRfc || user.workshop?.rfc || null,
      scrolledToEnd: parsed.data.scrolledToEnd,
    });
  } catch (e) {
    if (e instanceof NdaError) return { error: e.message };
    throw e;
  }

  // Si el taller aún no tenía RFC en su perfil, se guarda el declarado al firmar.
  if (!user.workshop?.rfc && parsed.data.workshopRfc) {
    await prisma.workshop
      .update({ where: { id: user.workshopId }, data: { rfc: parsed.data.workshopRfc } })
      .catch(() => undefined); // el RFC es único: si ya existe, no bloquea la firma
  }

  const base = rfq.kind === "TENDER" ? "licitaciones" : "solicitudes";
  revalidatePath(`/${base}/${folio}`);
  redirect(`/${base}/${folio}?nda=firmado`);
}

/** Registra que un taller consultó el detalle confidencial (o intentó sin NDA). */
export async function logConfidentialViewAction(rfqId: string, granted: boolean): Promise<void> {
  const user = await requireWorkshopUser();
  await logAssetAccess({
    rfqId,
    userId: user.id,
    workshopId: user.workshopId,
    action: granted ? "VIEW_DETAILS" : "DENIED_NO_NDA",
  });
}
