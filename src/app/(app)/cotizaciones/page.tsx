import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { Badge, Card, CardBody, CardHeader, CardTitle, EmptyState, PageHeader } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import { QUOTE_STATUS_LABEL, type QuoteStatus } from "@/lib/enums";

export const metadata = { title: "Mis cotizaciones" };

export default async function QuotesPage() {
  const user = await requireUser();
  if (!user.workshopId) return <EmptyState title="Registra tu taller para cotizar" />;

  const [sent, received] = await Promise.all([
    prisma.quote.findMany({
      where: { workshopId: user.workshopId },
      orderBy: { createdAt: "desc" },
      include: { rfq: { select: { folio: true, title: true, kind: true, closesAt: true } } },
    }),
    prisma.quote.findMany({
      where: { rfq: { buyerWorkshopId: user.workshopId }, status: { not: "DRAFT" } },
      orderBy: { createdAt: "desc" },
      include: {
        rfq: { select: { folio: true, title: true, kind: true } },
        workshop: { select: { tradeName: true, slug: true } },
      },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Cotizaciones"
        description="Las que enviaste a otros talleres y las que recibiste en tus publicaciones."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Enviadas ({sent.length})</CardTitle>
          </CardHeader>
          <CardBody className="p-0">
            {sent.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-steel-500">
                Aún no envías cotizaciones.
              </p>
            ) : (
              <ul className="divide-y divide-steel-100">
                {sent.map((q) => (
                  <li key={q.id}>
                    <Link
                      href={`/${q.rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${q.rfq.folio}`}
                      className="block px-5 py-4 hover:bg-steel-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-steel-500">{q.folio}</span>
                        <Badge tone={q.status === "AWARDED" ? "green" : "neutral"}>
                          {QUOTE_STATUS_LABEL[q.status as QuoteStatus]}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm font-medium text-steel-900">{q.rfq.title}</p>
                      <p className="mt-1 font-mono text-xs text-steel-600">
                        {formatMoney(q.totalCents)} · {q.leadTimeDays} días · enviada{" "}
                        {formatDate(q.submittedAt)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recibidas ({received.length})</CardTitle>
          </CardHeader>
          <CardBody className="p-0">
            {received.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-steel-500">
                Todavía no recibes propuestas.
              </p>
            ) : (
              <ul className="divide-y divide-steel-100">
                {received.map((q) => (
                  <li key={q.id}>
                    <Link
                      href={`/${q.rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${q.rfq.folio}`}
                      className="block px-5 py-4 hover:bg-steel-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-steel-900">
                          {q.workshop.tradeName}
                        </span>
                        <Badge tone={q.status === "AWARDED" ? "green" : "neutral"}>
                          {QUOTE_STATUS_LABEL[q.status as QuoteStatus]}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-steel-600">{q.rfq.title}</p>
                      <p className="mt-1 font-mono text-xs text-steel-600">
                        {formatMoney(q.totalCents)} · {q.leadTimeDays} días
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
