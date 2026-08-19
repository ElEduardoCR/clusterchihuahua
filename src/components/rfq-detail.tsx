import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { resolveRfqAccess } from "@/lib/access";
import { logAssetAccess } from "@/lib/nda";
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  DataRow,
  LockIcon,
  PageHeader,
  ShieldIcon,
} from "@/components/ui";
import { NdaGatePanel } from "@/components/nda-gate-panel";
import { ConfidentialBlock } from "@/components/confidential-block";
import { QuoteForm } from "@/components/quote-form";
import { QuestionBox } from "@/components/question-box";
import { OwnerPanel } from "@/components/owner-panel";
import { formatBytes, formatDate, formatDateTime, formatMoney, timeLeft } from "@/lib/format";
import {
  EXPORT_REGIME_LABEL,
  RFQ_KIND_LABEL,
  RFQ_STATUS_LABEL,
  RFQ_VISIBILITY_LABEL,
  type ExportRegime,
  type RfqKind,
  type RfqStatus,
  type RfqVisibility,
} from "@/lib/enums";

export async function RfqDetail({
  folio,
  expectedKind,
  banner,
}: {
  folio: string;
  expectedKind: "TENDER" | "DIRECT";
  banner?: { tone: "green"; text: string } | null;
}) {
  const user = await requireUser();

  const rfq = await prisma.rfq.findUnique({
    where: { folio },
    include: {
      buyerWorkshop: true,
      createdBy: { select: { firstName: true, lastName: true, jobTitle: true } },
      items: { orderBy: { lineNumber: "asc" } },
      attachments: { orderBy: { createdAt: "asc" } },
      capabilities: { include: { capability: true } },
      questions: {
        orderBy: { createdAt: "desc" },
        include: { askedByWorkshop: { select: { tradeName: true } } },
      },
      ndaTemplate: { select: { name: true, version: true } },
      _count: { select: { quotes: true, ndaAcceptances: true } },
    },
  });

  if (!rfq || rfq.kind !== expectedKind) notFound();

  const access = await resolveRfqAccess(rfq, user);
  if (access.level === "NONE") notFound();

  const confidential = access.level === "CONFIDENTIAL";
  const base = rfq.kind === "TENDER" ? "licitaciones" : "solicitudes";

  // Deja rastro de quién consultó qué. Es la evidencia de control de acceso.
  if (user.workshopId && !access.isOwner) {
    await logAssetAccess({
      rfqId: rfq.id,
      userId: user.id,
      workshopId: user.workshopId,
      action: confidential ? "VIEW_DETAILS" : "DENIED_NO_NDA",
    });
  }

  const myQuote = user.workshopId
    ? await prisma.quote.findUnique({
        where: { rfqId_workshopId: { rfqId: rfq.id, workshopId: user.workshopId } },
      })
    : null;

  const criteria: { criterio: string; peso: number }[] = rfq.evaluationCriteria
    ? JSON.parse(rfq.evaluationCriteria)
    : [];

  const closed = rfq.closesAt ? rfq.closesAt < new Date() : false;
  const blockedReason =
    user.workshop?.status !== "VERIFIED"
      ? "Tu taller debe estar verificado por la coordinación para firmar NDA y cotizar."
      : undefined;

  return (
    <>
      {banner && (
        <div className="mb-6 rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {banner.text}
        </div>
      )}

      <PageHeader
        eyebrow={
          <>
            <Link href={`/${base}`} className="font-mono text-xs text-steel-500 hover:text-steel-900">
              {rfq.folio}
            </Link>
            <Badge tone="dark">{RFQ_KIND_LABEL[rfq.kind as RfqKind]}</Badge>
            <Badge tone={rfq.status === "PUBLISHED" ? "green" : "neutral"}>
              {RFQ_STATUS_LABEL[rfq.status as RfqStatus]}
            </Badge>
            <Badge>{RFQ_VISIBILITY_LABEL[rfq.visibility as RfqVisibility]}</Badge>
            {rfq.requiresNda && (
              <Badge tone={access.isOwner ? "dark" : confidential ? "green" : "amber"}>
                <LockIcon className="size-3" />
                {access.isOwner ? "Protegido con NDA" : confidential ? "NDA firmado" : "Requiere NDA"}
              </Badge>
            )}
            {rfq.exportControlRegime !== "NONE" && (
              <Badge tone="red">
                {EXPORT_REGIME_LABEL[rfq.exportControlRegime as ExportRegime]}
              </Badge>
            )}
          </>
        }
        title={rfq.title}
        description={`Publica ${rfq.buyerWorkshop.tradeName} · ${rfq.buyerWorkshop.city}`}
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {rfq.requiresNda && !access.isOwner && (
            <NdaGatePanel
              folio={rfq.folio}
              gate={access.nda}
              termMonths={rfq.ndaTermMonths}
              exportRegime={rfq.exportControlRegime}
              exportNotes={rfq.exportControlNotes}
              extraClauses={rfq.ndaExtraClauses}
              disclosingName={rfq.buyerWorkshop.legalName}
              canSign={!blockedReason}
              blockedReason={blockedReason}
            />
          )}

          <Card>
            <CardHeader>
              <CardTitle>Resumen público</CardTitle>
            </CardHeader>
            <CardBody>
              <p className="whitespace-pre-line text-sm leading-relaxed text-steel-700">
                {rfq.publicSummary}
              </p>
              {rfq.capabilities.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {rfq.capabilities.map((c) => (
                    <Badge key={c.id}>{c.capability.name}</Badge>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          {rfq.privateDetails && (
            <ConfidentialBlock granted={confidential} label="Detalle técnico" isOwner={access.isOwner}>
              <p className="whitespace-pre-line text-sm leading-relaxed text-steel-700">
                {rfq.privateDetails}
              </p>
            </ConfidentialBlock>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Partidas ({rfq.items.length})</CardTitle>
            </CardHeader>
            <CardBody className="overflow-x-auto p-0">
              <table className="w-full min-w-125 text-sm">
                <thead className="border-b border-steel-200 bg-steel-50 text-left text-xs uppercase tracking-wide text-steel-500">
                  <tr>
                    <th className="px-4 py-2 font-medium">#</th>
                    <th className="px-4 py-2 font-medium">Descripción</th>
                    <th className="px-4 py-2 font-medium">Cantidad</th>
                    <th className="px-4 py-2 font-medium">Material</th>
                    <th className="px-4 py-2 font-medium">Proceso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-steel-100">
                  {rfq.items.map((item) => {
                    const hidden = item.isConfidential && !confidential;
                    return (
                      <tr key={item.id} className={hidden ? "bg-amber-50/50" : undefined}>
                        <td className="px-4 py-3 font-mono text-xs text-steel-500">
                          {item.lineNumber}
                        </td>
                        <td className="px-4 py-3">
                          {hidden ? (
                            <span className="flex items-center gap-2 text-amber-800">
                              <LockIcon className="size-3.5" />
                              Detalle reservado — requiere NDA
                            </span>
                          ) : (
                            <>
                              <span className="text-steel-900">{item.description}</span>
                              {item.partNumber && (
                                <span className="ml-2 font-mono text-xs text-steel-500">
                                  {item.partNumber}
                                </span>
                              )}
                              {item.toleranceMm && (
                                <span className="mt-0.5 block text-xs text-steel-500">
                                  Tolerancia ±{item.toleranceMm} mm
                                  {item.finish ? ` · ${item.finish}` : ""}
                                </span>
                              )}
                            </>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-steel-700">
                          {item.quantity.toLocaleString("es-MX")} {item.unit}
                        </td>
                        <td className="px-4 py-3 text-steel-600">
                          {hidden ? "—" : (item.material ?? "—")}
                        </td>
                        <td className="px-4 py-3 text-steel-600">
                          {hidden ? "—" : (item.process ?? "—")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardBody>
          </Card>

          {rfq.attachments.length > 0 && (
            <Card>
              <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Archivos ({rfq.attachments.length})</CardTitle>
                {rfq.requiresNda && (
                  <span className="text-xs text-steel-500">
                    Cada descarga queda registrada con tu nombre, taller, fecha e IP.
                  </span>
                )}
              </CardHeader>
              <CardBody className="p-0">
                <ul className="divide-y divide-steel-100">
                  {rfq.attachments.map((a) => {
                    const locked = a.confidentiality === "NDA_PROTECTED" && !confidential;
                    return (
                      <li
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                      >
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 truncate text-sm text-steel-900">
                            {locked && <LockIcon className="size-3.5 shrink-0 text-amber-600" />}
                            {a.filename}
                          </p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-steel-500">
                            <span>{formatBytes(a.sizeBytes)}</span>
                            <span className="font-mono">SHA-256 {a.sha256.slice(0, 12)}…</span>
                            {a.isExportControlled && <Badge tone="red">Control de exportación</Badge>}
                          </p>
                        </div>
                        {locked ? (
                          <Badge tone="amber">Requiere NDA</Badge>
                        ) : (
                          <a
                            href={`/api/archivos/${a.id}`}
                            className="rounded border border-steel-300 px-3 py-1.5 text-sm font-medium text-steel-800 hover:bg-steel-100"
                          >
                            Descargar
                          </a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </CardBody>
            </Card>
          )}

          <QuestionBox
            folio={rfq.folio}
            isOwner={access.isOwner}
            canAsk={!access.isOwner && confidential && rfq.status === "PUBLISHED"}
            questionsOpen={!rfq.questionsCloseAt || rfq.questionsCloseAt > new Date()}
            questions={rfq.questions.map((q) => ({
              id: q.id,
              question: q.question,
              answer: q.answer,
              answeredAt: q.answeredAt,
              createdAt: q.createdAt,
              askedBy: q.askedByWorkshop.tradeName,
            }))}
          />

          {access.isOwner && <OwnerPanel rfqId={rfq.id} folio={rfq.folio} status={rfq.status} />}
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Datos del proyecto</CardTitle>
            </CardHeader>
            <CardBody>
              <dl>
                <DataRow label="Cierre de propuestas">
                  <span className={closed ? "text-steel-500" : "text-amber-brand"}>
                    {rfq.closesAt ? `${formatDate(rfq.closesAt)} · ${timeLeft(rfq.closesAt)}` : "—"}
                  </span>
                </DataRow>
                {rfq.questionsCloseAt && (
                  <DataRow label="Cierre de preguntas">{formatDate(rfq.questionsCloseAt)}</DataRow>
                )}
                {rfq.requiredDeliveryAt && (
                  <DataRow label="Entrega requerida">{formatDate(rfq.requiredDeliveryAt)}</DataRow>
                )}
                {rfq.processType && <DataRow label="Proceso">{rfq.processType}</DataRow>}
                {rfq.quantity && (
                  <DataRow label="Volumen">
                    <span className="font-mono">
                      {rfq.quantity.toLocaleString("es-MX")} {rfq.unit}
                    </span>
                  </DataRow>
                )}
                {rfq.deliveryCity && <DataRow label="Entrega en">{rfq.deliveryCity}</DataRow>}
                {rfq.incoterm && <DataRow label="Incoterm">{rfq.incoterm}</DataRow>}
                <DataRow label="Cotizaciones recibidas">{rfq._count.quotes}</DataRow>
                {rfq.requiresNda && (
                  <DataRow label="NDA firmados">{rfq._count.ndaAcceptances}</DataRow>
                )}
                <DataRow label="Publicada">{formatDateTime(rfq.publishedAt)}</DataRow>
              </dl>
            </CardBody>
          </Card>

          {criteria.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Criterios de evaluación</CardTitle>
              </CardHeader>
              <CardBody>
                <ul className="space-y-3">
                  {criteria.map((c) => (
                    <li key={c.criterio}>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="text-steel-700">{c.criterio}</span>
                        <span className="font-mono font-medium text-steel-900">{c.peso}%</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-steel-100">
                        <div
                          className="h-1.5 rounded-full bg-amber-brand"
                          style={{ width: `${c.peso}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-steel-500">
                  Publicados por el comprador antes de recibir propuestas.
                </p>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Quién publica</CardTitle>
            </CardHeader>
            <CardBody>
              <Link
                href={`/talleres/${rfq.buyerWorkshop.slug}`}
                className="font-medium text-steel-900 underline underline-offset-4"
              >
                {rfq.buyerWorkshop.tradeName}
              </Link>
              <p className="mt-1 text-sm text-steel-600">{rfq.buyerWorkshop.legalName}</p>
              <p className="mt-1 text-sm text-steel-500">
                {rfq.buyerWorkshop.city}, {rfq.buyerWorkshop.state}
              </p>
              {rfq.buyerWorkshop.status === "VERIFIED" && (
                <Badge tone="green" className="mt-3">
                  <ShieldIcon className="size-3" />
                  Taller verificado
                </Badge>
              )}
              <p className="mt-3 text-xs text-steel-500">
                Contacto: {rfq.createdBy.firstName} {rfq.createdBy.lastName}
                {rfq.createdBy.jobTitle ? ` · ${rfq.createdBy.jobTitle}` : ""}
              </p>
            </CardBody>
          </Card>

          {!access.isOwner && (
            <QuoteForm
              folio={rfq.folio}
              canQuote={access.canQuote}
              requiresNda={rfq.requiresNda}
              ndaGranted={confidential}
              closed={closed || rfq.status !== "PUBLISHED"}
              existing={
                myQuote && {
                  folio: myQuote.folio,
                  status: myQuote.status,
                  totalCents: myQuote.totalCents,
                  leadTimeDays: myQuote.leadTimeDays,
                  submittedAt: myQuote.submittedAt,
                }
              }
            />
          )}

          {rfq.requiresNda && (
            <Card className="border-steel-300 bg-steel-100">
              <CardBody>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-steel-900">
                  <ShieldIcon className="size-4" />
                  Cómo se protege esta información
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-steel-600">
                  <li>· El texto del NDA se muestra íntegro antes de aceptar.</li>
                  <li>· Se sella con SHA-256 el documento exacto que firmaste.</li>
                  <li>· Se registra fecha, IP y navegador del acto de firma.</li>
                  <li>· Cada descarga de material protegido queda en bitácora.</li>
                  <li>· La plataforma no accede al material técnico de las partes.</li>
                </ul>
                <Link
                  href="/legal/confidencialidad"
                  className="mt-3 inline-block text-xs font-medium text-amber-brand underline underline-offset-4"
                >
                  Fundamento legal completo
                </Link>
              </CardBody>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}

export function quoteSummary(totalCents: number) {
  return formatMoney(totalCents);
}
