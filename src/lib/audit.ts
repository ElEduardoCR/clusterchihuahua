import "server-only";
import { prisma } from "@/lib/prisma";
import { requestContext } from "@/lib/auth";

/**
 * Bitacora append-only. Sostiene, junto con AssetAccessLog y
 * NdaAcceptanceEvent, la acreditacion de "medidas razonables" de
 * confidencialidad que exige el art. 163 LFPPI para el secreto industrial.
 */
export async function audit(params: {
  actorUserId?: string | null;
  actorWorkshopId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const { ipAddress, userAgent } = await requestContext();
  await prisma.auditLog.create({
    data: {
      actorUserId: params.actorUserId ?? null,
      actorWorkshopId: params.actorWorkshopId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      metadata: params.metadata ? JSON.stringify(params.metadata) : null,
      ipAddress,
      userAgent,
    },
  });
}
