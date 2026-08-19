import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { awardQuoteAction, closeRfqAction } from "@/app/actions/rfq";
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, ShieldIcon } from "@/components/ui";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import {
  INVITATION_STATUS_LABEL,
  QUOTE_STATUS_LABEL,
  type InvitationStatus,
  type QuoteStatus,
} from "@/lib/enums";

/**
 * Vista exclusiva del taller que publica: comparativa de propuestas, quien
 * firmo el NDA y bitacora de accesos al material confidencial.
 *
 * La bitacora no es adorno: si algun dia hay que acreditar ante un juez que se
 * tomaron "medidas razonables" para proteger el secreto industrial (art. 163
 * LFPPI), esta tabla y los sellos de firma son la prueba.
 */
export async function OwnerPanel({
  rfqId,
  folio,
  status,
}: {
  rfqId: string;
  folio: string;
  status: string;
}) {
  const [quotes, acceptances, invitations, accessLogs] = await Promise.all([
    prisma.quote.findMany({
      where: { rfqId, status: { not: "DRAFT" } },
      orderBy: { totalCents: "asc" },
      include: { workshop: { select: { tradeName: true, slug: true, city: true } } },
    }),
    prisma.ndaAcceptance.findMany({
      where: { rfqId },
      orderBy: { acceptedAt: "desc" },
      include: { workshop: { select: { tradeName: true, slug: true } } },
    }),
    prisma.rfqInvitation.findMany({
      where: { rfqId },
      include: { workshop: { select: { tradeName: true, slug: true } } },
    }),
    prisma.assetAccessLog.findMany({
      where: { rfqId },
      orderBy: { createdAt: "desc" },
      take: 25,
      include: {
        workshop: { select: { tradeName: true } },
        user: { select: { firstName: true, lastName: true } },
        attachment: { select: { filename: true } },
      },
    }),
  ]);

  const best = quotes.find((q) => q.status === "SUBMITTED" || q.status === "SHORTLISTED");
  const awarded = quotes.find((q) => q.status === "AWARDED");

  const accessLabel: Record<string, string> = {
    VIEW_DETAILS: "Consultó el detalle",
    DOWNLOAD: "Descargó archivo",
    PREVIEW: "Previsualizó",
    DENIED_NO_NDA: "Intento sin NDA (bloqueado)",
  };

  return (
    <div className="space-y-6">
      <Card className="border-steel-400">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 bg-steel-100">
          <CardTitle>Propuestas recibidas ({quotes.length})</CardTitle>
          {status === "PUBLISHED" && quotes.length > 0 && (
            <form action={closeRfqAction}>
              <input type="hidden" name="folio" value={folio} />
              <Button type="submit" variant="outline" size="sm">
                Cerrar recepción y evaluar
              </Button>
            </form>
          )}
        </CardHeader>
        <CardBody className="p-0">
          {quotes.length === 0 ? (
            <p className="px-5 py-6 text-sm text-steel-500">Aún no recibes propuestas.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-150 text-sm">
                <thead className="border-b border-steel-200 bg-steel-50 text-left text-xs uppercase tracking-wide text-steel-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Taller</th>
                    <th className="px-4 py-2 font-medium">Monto</th>
                    <th className="px-4 py-2 font-medium">Entrega</th>
                    <th className="px-4 py-2 font-medium">Vigencia</th>
                    <th className="px-4 py-2 font-medium">Estado</th>
                    <th className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-steel-100">
                  {quotes.map((q) => (
                    <tr key={q.id} className={q.status === "AWARDED" ? "bg-emerald-50" : undefined}>
                      <td className="px-4 py-3">
                        <Link
                          href={`/talleres/${q.workshop.slug}`}
                          className="font-medium text-steel-900 underline underline-offset-4"
                        >
                          {q.workshop.tradeName}
                        </Link>
                        <span className="block text-xs text-steel-500">
                          {q.workshop.city} · {q.folio}
                        </span>
                        {q.notes && (
                          <span className="mt-1 block max-w-xs text-xs text-steel-600">{q.notes}</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="font-mono font-semibold text-steel-900">
                          {formatMoney(q.totalCents)}
                        </span>
                        {best && q.id === best.id && quotes.length > 1 && (
                          <Badge tone="green" className="ml-2">
                            Más bajo
                          </Badge>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-steel-700">
                        {q.leadTimeDays} días
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-steel-600">
                        {formatDate(q.validUntil)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={q.status === "AWARDED" ? "green" : "neutral"}>
                          {QUOTE_STATUS_LABEL[q.status as QuoteStatus]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!awarded && (q.status === "SUBMITTED" || q.status === "SHORTLISTED") && (
                          <form action={awardQuoteAction}>
                            <input type="hidden" name="folio" value={folio} />
                            <input type="hidden" name="quoteId" value={q.id} />
                            <Button type="submit" size="sm" variant="accent">
                              Adjudicar
                            </Button>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {invitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Talleres invitados ({invitations.length})</CardTitle>
          </CardHeader>
          <CardBody className="p-0">
            <ul className="divide-y divide-steel-100">
              {invitations.map((inv) => (
                <li key={inv.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <Link
                    href={`/talleres/${inv.workshop.slug}`}
                    className="text-sm font-medium text-steel-900 underline underline-offset-4"
                  >
                    {inv.workshop.tradeName}
                  </Link>
                  <Badge tone={inv.status === "QUOTED" ? "green" : "neutral"}>
                    {INVITATION_STATUS_LABEL[inv.status as InvitationStatus] ?? inv.status}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldIcon className="size-4 text-emerald-700" />
            Convenios firmados ({acceptances.length})
          </CardTitle>
        </CardHeader>
        <CardBody className="p-0">
          {acceptances.length === 0 ? (
            <p className="px-5 py-6 text-sm text-steel-500">
              Nadie ha firmado el NDA de este proyecto todavía.
            </p>
          ) : (
            <ul className="divide-y divide-steel-100">
              {acceptances.map((a) => (
                <li key={a.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link
                      href={`/talleres/${a.workshop.slug}`}
                      className="font-medium text-steel-900 underline underline-offset-4"
                    >
                      {a.workshopLegalName}
                    </Link>
                    <span className="text-xs text-steel-500">{formatDateTime(a.acceptedAt)}</span>
                  </div>
                  <p className="mt-1 text-sm text-steel-600">
                    Firmó {a.signerName} · {a.signerTitle}
                    {a.workshopRfc && ` · RFC ${a.workshopRfc}`}
                  </p>
                  <p className="mt-1 font-mono text-xs text-steel-500">
                    SHA-256 {a.documentHash.slice(0, 32)}… · IP {a.ipAddress ?? "—"}
                  </p>
                  <p className="mt-1 text-xs text-steel-500">
                    Vigente hasta {formatDate(a.expiresAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Bitácora de accesos</CardTitle>
          <span className="text-xs text-steel-500">Últimos 25 eventos</span>
        </CardHeader>
        <CardBody className="p-0">
          {accessLogs.length === 0 ? (
            <p className="px-5 py-6 text-sm text-steel-500">Sin accesos registrados.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-125 text-sm">
                <thead className="border-b border-steel-200 bg-steel-50 text-left text-xs uppercase tracking-wide text-steel-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">Cuándo</th>
                    <th className="px-4 py-2 font-medium">Quién</th>
                    <th className="px-4 py-2 font-medium">Acción</th>
                    <th className="px-4 py-2 font-medium">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-steel-100">
                  {accessLogs.map((log) => (
                    <tr key={log.id} className={log.action === "DENIED_NO_NDA" ? "bg-amber-50" : undefined}>
                      <td className="whitespace-nowrap px-4 py-2 text-xs text-steel-500">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="px-4 py-2">
                        <span className="text-steel-900">{log.workshop.tradeName}</span>
                        <span className="block text-xs text-steel-500">
                          {log.user.firstName} {log.user.lastName}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-steel-700">
                        {accessLabel[log.action] ?? log.action}
                        {log.attachment && (
                          <span className="block text-xs text-steel-500">
                            {log.attachment.filename}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2 font-mono text-xs text-steel-500">
                        {log.ipAddress ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
