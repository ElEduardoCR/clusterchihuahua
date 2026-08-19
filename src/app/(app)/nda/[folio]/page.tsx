import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireWorkshopUser } from "@/lib/auth";
import { renderNda, ndaGate } from "@/lib/nda";
import { resolveRfqAccess } from "@/lib/access";
import { Badge, Card, CardBody, CardHeader, CardTitle, DataRow, LockIcon, PageHeader, ShieldIcon } from "@/components/ui";
import { Markdown } from "@/lib/markdown";
import { NdaSignForm } from "./sign-form";
import { formatDate, formatDateTime } from "@/lib/format";
import { EXPORT_REGIME_LABEL, NDA_METHOD_LABEL, type ExportRegime, type NdaMethod } from "@/lib/enums";

export async function generateMetadata({ params }: { params: Promise<{ folio: string }> }) {
  const { folio } = await params;
  return { title: `NDA ${folio}` };
}

export default async function NdaPage({ params }: { params: Promise<{ folio: string }> }) {
  const { folio } = await params;
  const user = await requireWorkshopUser();

  const rfq = await prisma.rfq.findUnique({
    where: { folio },
    include: { buyerWorkshop: true, ndaTemplate: true },
  });
  if (!rfq || !rfq.requiresNda || !rfq.ndaTemplate) notFound();

  const access = await resolveRfqAccess(rfq, user);
  if (access.level === "NONE") notFound();
  if (access.isOwner) redirect(`/${rfq.kind === "TENDER" ? "licitaciones" : "solicitudes"}/${folio}`);

  const base = rfq.kind === "TENDER" ? "licitaciones" : "solicitudes";
  const gate = await ndaGate(rfq.id, user.workshopId);

  // Ya firmado: se muestra el documento exacto que se aceptó, con su evidencia.
  if (gate.granted && gate.reason === "FIRMADO") {
    const acceptance = await prisma.ndaAcceptance.findUniqueOrThrow({
      where: { rfqId_workshopId: { rfqId: rfq.id, workshopId: user.workshopId } },
      include: { events: { orderBy: { createdAt: "asc" } }, template: true },
    });

    return (
      <>
        <PageHeader
          eyebrow={
            <>
              <Link href={`/${base}/${folio}`} className="font-mono text-xs text-steel-500">
                {folio}
              </Link>
              <Badge tone="green">
                <ShieldIcon className="size-3" />
                Firmado
              </Badge>
            </>
          }
          title="Convenio de confidencialidad firmado"
          description={`Entre ${rfq.buyerWorkshop.legalName} y ${acceptance.workshopLegalName}`}
        />

        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Card>
            <CardBody>
              <Markdown source={acceptance.renderedText} className="text-sm text-steel-800" />
            </CardBody>
          </Card>

          <aside className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Constancia de la firma</CardTitle>
              </CardHeader>
              <CardBody>
                <dl>
                  <DataRow label="Firmante">{acceptance.signerName}</DataRow>
                  <DataRow label="Cargo">{acceptance.signerTitle}</DataRow>
                  <DataRow label="Empresa obligada">{acceptance.workshopLegalName}</DataRow>
                  <DataRow label="RFC">{acceptance.workshopRfc ?? "—"}</DataRow>
                  <DataRow label="Fecha y hora">{formatDateTime(acceptance.acceptedAt)}</DataRow>
                  <DataRow label="Vigencia hasta">{formatDate(acceptance.expiresAt)}</DataRow>
                  <DataRow label="Método">
                    {NDA_METHOD_LABEL[acceptance.method as NdaMethod] ?? acceptance.method}
                  </DataRow>
                  <DataRow label="Dirección IP">
                    <span className="font-mono text-xs">{acceptance.ipAddress ?? "—"}</span>
                  </DataRow>
                </dl>
                <div className="mt-4 rounded border border-steel-200 bg-steel-50 p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-steel-500">
                    Huella del documento (SHA-256)
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-steel-800">
                    {acceptance.documentHash}
                  </p>
                  {acceptance.evidenceHash && (
                    <>
                      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-steel-500">
                        Sello de la cadena de evidencia
                      </p>
                      <p className="mt-1 break-all font-mono text-xs text-steel-800">
                        {acceptance.evidenceHash}
                      </p>
                    </>
                  )}
                </div>
                <p className="mt-3 text-xs text-steel-500">
                  Cualquier cambio en una sola letra del texto produce una huella distinta. Esto es
                  lo que permite acreditar, en su caso, qué se firmó exactamente.
                </p>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Bitácora del acto de firma</CardTitle>
              </CardHeader>
              <CardBody>
                <ol className="space-y-2 text-sm">
                  {acceptance.events.map((e) => (
                    <li key={e.id} className="flex items-baseline justify-between gap-3">
                      <span className="text-steel-700">
                        {
                          {
                            TERMS_DISPLAYED: "Se mostró el texto íntegro",
                            SCROLLED_TO_END: "Se recorrió el documento hasta el final",
                            IDENTITY_CONFIRMED: "Se declaró identidad y facultades",
                            CHECKBOX_CHECKED: "Se marcó la aceptación expresa",
                            SUBMITTED: "Se envió la aceptación",
                          }[e.type] ?? e.type
                        }
                      </span>
                      <span className="shrink-0 font-mono text-xs text-steel-500">
                        {formatDateTime(e.createdAt)}
                      </span>
                    </li>
                  ))}
                </ol>
              </CardBody>
            </Card>

            <Link
              href={`/${base}/${folio}`}
              className="block rounded-md bg-steel-900 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-steel-800"
            >
              Volver al proyecto
            </Link>
          </aside>
        </div>
      </>
    );
  }

  // No firmado: se renderiza el texto con los datos reales de ambas partes.
  const termMonths = rfq.ndaTermMonths ?? rfq.ndaTemplate.defaultTermMonths;
  const preview = renderNda(rfq.ndaTemplate.bodyMarkdown, {
    disclosingLegalName: rfq.buyerWorkshop.legalName,
    disclosingRfc: rfq.buyerWorkshop.rfc,
    receivingLegalName: user.workshop?.legalName ?? "",
    receivingRfc: user.workshop?.rfc ?? null,
    signerName: user.fullName,
    signerTitle: user.jobTitle ?? "Representante legal",
    folio: rfq.folio,
    subject: rfq.title,
    termMonths,
    governingLaw: rfq.ndaTemplate.governingLaw,
    jurisdiction: rfq.ndaTemplate.jurisdiction,
    penaltyCents: rfq.ndaTemplate.penaltyCents,
    extraClauses: rfq.ndaExtraClauses,
    exportControlRegime: rfq.exportControlRegime,
    exportControlNotes: rfq.exportControlNotes,
  });

  const blocked = user.workshop?.status !== "VERIFIED";

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href={`/${base}/${folio}`} className="font-mono text-xs text-steel-500">
              {folio}
            </Link>
            <Badge tone="amber">
              <LockIcon className="size-3" />
              Pendiente de firma
            </Badge>
            {rfq.exportControlRegime !== "NONE" && (
              <Badge tone="red">
                {EXPORT_REGIME_LABEL[rfq.exportControlRegime as ExportRegime]}
              </Badge>
            )}
          </>
        }
        title="Convenio de confidencialidad"
        description={`${rfq.buyerWorkshop.legalName} exige este convenio antes de mostrar el material técnico de "${rfq.title}".`}
      />

      <div className="mb-6 rounded-lg border border-steel-300 bg-white p-5">
        <h2 className="text-sm font-semibold text-steel-900">Antes de firmar, ten claro esto</h2>
        <ul className="mt-3 grid gap-2 text-sm text-steel-700 sm:grid-cols-2">
          <li>· Obligas a <strong>{user.workshop?.legalName}</strong>, no a ti en lo personal.</li>
          <li>· La obligación dura <strong>{termMonths} meses</strong> desde hoy.</li>
          <li>· No podrás subcontratar el trabajo sin autorización escrita.</li>
          <li>· No podrás hacer ingeniería inversa de las piezas.</li>
          <li>· Se pacta pena convencional por incumplimiento.</li>
          <li>· Si el secreto industrial subsiste, la obligación también.</li>
        </ul>
        <p className="mt-3 text-xs text-steel-500">
          Esto es un resumen orientativo, no sustituye la lectura del texto. Si tienes duda,
          consúltalo con tu abogado antes de aceptar: es un contrato exigible.
        </p>
      </div>

      {blocked ? (
        <Card className="border-amber-300">
          <CardBody className="text-center">
            <p className="font-medium text-amber-900">Tu taller aún no está verificado</p>
            <p className="mt-1 text-sm text-amber-800">
              La coordinación del clúster debe verificar tu taller antes de que puedas firmar
              convenios de confidencialidad y acceder a material protegido.
            </p>
          </CardBody>
        </Card>
      ) : (
        <NdaSignForm
          folio={folio}
          documentText={preview.text}
          documentHash={preview.hash}
          defaults={{
            signerName: user.fullName,
            signerTitle: user.jobTitle ?? "",
            workshopLegalName: user.workshop?.legalName ?? "",
            workshopRfc: user.workshop?.rfc ?? "",
          }}
        />
      )}
    </>
  );
}
