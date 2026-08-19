import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  EmptyState,
  LinkButton,
  LockIcon,
  PageHeader,
} from "@/components/ui";
import { RfqCard } from "@/components/rfq-card";
import { formatDate, formatMoney, timeLeft } from "@/lib/format";
import { QUOTE_STATUS_LABEL, RFQ_STATUS_LABEL, type QuoteStatus, type RfqStatus } from "@/lib/enums";

export const metadata = { title: "Panel" };

export default async function DashboardPage() {
  const user = await requireUser();
  const workshopId = user.workshopId;

  if (!workshopId) {
    return (
      <EmptyState
        title="Aún no tienes un taller asociado"
        description="Registra tu taller para publicar solicitudes y participar en licitaciones."
        action={<LinkButton href="/registro/taller">Registrar taller</LinkButton>}
      />
    );
  }

  const now = new Date();
  const [openTenders, myRfqs, myQuotes, pendingInvites, pendingCount] = await Promise.all([
    prisma.rfq.findMany({
      where: {
        kind: "TENDER",
        status: "PUBLISHED",
        visibility: "PUBLIC",
        buyerWorkshopId: { not: workshopId },
        OR: [{ closesAt: null }, { closesAt: { gt: now } }],
      },
      orderBy: { publishedAt: "desc" },
      take: 4,
      include: {
        buyerWorkshop: { select: { tradeName: true, city: true, slug: true } },
        _count: { select: { quotes: true } },
        ndaAcceptances: { where: { workshopId }, select: { id: true } },
      },
    }),
    prisma.rfq.findMany({
      where: { buyerWorkshopId: workshopId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { _count: { select: { quotes: true, ndaAcceptances: true } } },
    }),
    prisma.quote.findMany({
      where: { workshopId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { rfq: { select: { folio: true, title: true, kind: true, status: true } } },
    }),
    prisma.rfqInvitation.findMany({
      where: { workshopId, status: { in: ["PENDING", "NDA_REQUIRED", "VIEWED"] } },
      take: 6,
      include: {
        rfq: {
          select: {
            folio: true,
            title: true,
            kind: true,
            requiresNda: true,
            closesAt: true,
            buyerWorkshop: { select: { tradeName: true } },
          },
        },
      },
    }),
    prisma.rfqInvitation.count({
      where: { workshopId, status: { in: ["PENDING", "NDA_REQUIRED"] } },
    }),
  ]);

  const stats = [
    { label: "Invitaciones sin responder", value: pendingCount },
    {
      label: "Mis publicaciones activas",
      value: myRfqs.filter((r) => r.status === "PUBLISHED").length,
    },
    { label: "Cotizaciones enviadas", value: myQuotes.filter((q) => q.status !== "DRAFT").length },
    { label: "Adjudicaciones ganadas", value: myQuotes.filter((q) => q.status === "AWARDED").length },
  ];

  return (
    <>
      <PageHeader
        title={`Hola, ${user.firstName}`}
        description={`${user.workshop?.tradeName} · ${
          user.workshop?.status === "VERIFIED" ? "Taller verificado" : "Verificación pendiente"
        }`}
        action={
          <div className="flex gap-2">
            <LinkButton href="/solicitudes/nueva" variant="outline">
              Pedir cotización
            </LinkButton>
            <LinkButton href="/licitaciones/nueva" variant="accent">
              Publicar licitación
            </LinkButton>
          </div>
        }
      />

      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-xs uppercase tracking-wide text-steel-500">{s.label}</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-steel-900">{s.value}</p>
          </Card>
        ))}
      </div>

      {pendingInvites.length > 0 && (
        <Card className="mb-8 border-amber-300">
          <CardHeader className="border-amber-200 bg-amber-50">
            <CardTitle className="flex items-center gap-2 text-amber-900">
              <LockIcon />
              Te están esperando
            </CardTitle>
          </CardHeader>
          <CardBody className="p-0">
            <ul className="divide-y divide-steel-100">
              {pendingInvites.map((inv) => {
                const base = inv.rfq.kind === "TENDER" ? "licitaciones" : "solicitudes";
                return (
                  <li key={inv.id}>
                    <Link
                      href={`/${base}/${inv.rfq.folio}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-steel-50"
                    >
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-steel-900">
                          <span className="font-mono text-xs text-steel-500">{inv.rfq.folio}</span>
                          {inv.rfq.title}
                        </p>
                        <p className="text-xs text-steel-500">
                          Invitación de {inv.rfq.buyerWorkshop.tradeName} · {timeLeft(inv.rfq.closesAt)}
                        </p>
                      </div>
                      {inv.rfq.requiresNda && (
                        <Badge tone="amber">
                          <LockIcon className="size-3" />
                          Firma el NDA para ver el detalle
                        </Badge>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>
      )}

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-lg font-semibold text-steel-900">Licitaciones abiertas</h2>
            <Link href="/licitaciones" className="text-sm text-amber-brand underline underline-offset-4">
              Ver todas
            </Link>
          </div>
          {openTenders.length === 0 ? (
            <EmptyState title="No hay licitaciones abiertas ahora mismo" />
          ) : (
            <div className="grid gap-4">
              {openTenders.map((t) => (
                <RfqCard key={t.folio} rfq={{ ...t, ndaSigned: t.ndaAcceptances.length > 0 }} />
              ))}
            </div>
          )}
        </section>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Lo que publiqué</CardTitle>
              <Link href="/solicitudes" className="text-xs text-amber-brand">
                Ver todo
              </Link>
            </CardHeader>
            <CardBody className="p-0">
              {myRfqs.length === 0 ? (
                <p className="px-5 py-6 text-sm text-steel-500">Todavía no publicas nada.</p>
              ) : (
                <ul className="divide-y divide-steel-100">
                  {myRfqs.map((r) => (
                    <li key={r.id}>
                      <Link
                        href={`/${r.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${r.folio}`}
                        className="block px-5 py-3 hover:bg-steel-50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-steel-500">{r.folio}</span>
                          <Badge tone={r.status === "PUBLISHED" ? "green" : "neutral"}>
                            {RFQ_STATUS_LABEL[r.status as RfqStatus]}
                          </Badge>
                        </div>
                        <p className="mt-1 truncate text-sm text-steel-900">{r.title}</p>
                        <p className="mt-1 text-xs text-steel-500">
                          {r._count.quotes} cotización{r._count.quotes === 1 ? "" : "es"}
                          {r.requiresNda && ` · ${r._count.ndaAcceptances} NDA firmado(s)`}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Mis cotizaciones</CardTitle>
              <Link href="/cotizaciones" className="text-xs text-amber-brand">
                Ver todo
              </Link>
            </CardHeader>
            <CardBody className="p-0">
              {myQuotes.length === 0 ? (
                <p className="px-5 py-6 text-sm text-steel-500">Aún no envías cotizaciones.</p>
              ) : (
                <ul className="divide-y divide-steel-100">
                  {myQuotes.map((q) => (
                    <li key={q.id}>
                      <Link
                        href={`/${q.rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${q.rfq.folio}`}
                        className="block px-5 py-3 hover:bg-steel-50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-steel-500">{q.folio}</span>
                          <Badge tone={q.status === "AWARDED" ? "green" : "neutral"}>
                            {QUOTE_STATUS_LABEL[q.status as QuoteStatus]}
                          </Badge>
                        </div>
                        <p className="mt-1 truncate text-sm text-steel-900">{q.rfq.title}</p>
                        <p className="mt-1 font-mono text-xs text-steel-600">
                          {formatMoney(q.totalCents)} · {q.leadTimeDays} días · {formatDate(q.submittedAt)}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
