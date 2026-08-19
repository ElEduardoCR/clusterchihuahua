import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  DataRow,
  LinkButton,
  PageHeader,
  ShieldIcon,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import {
  CAPABILITY_CATEGORY_LABEL,
  COMPANY_SIZE_LABEL,
  EQUIPMENT_CATEGORY_LABEL,
  WORKSHOP_STATUS_LABEL,
  type CapabilityCategory,
  type CompanySize,
  type EquipmentCategory,
  type WorkshopStatus,
} from "@/lib/enums";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const w = await prisma.workshop.findUnique({ where: { slug }, select: { tradeName: true } });
  return { title: w?.tradeName ?? "Taller" };
}

export default async function WorkshopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser();

  const workshop = await prisma.workshop.findUnique({
    where: { slug },
    include: {
      capabilities: { include: { capability: true } },
      certifications: { include: { certification: true } },
      equipment: true,
      materials: { include: { material: true } },
      _count: { select: { quotes: true, buyerRfqs: true } },
    },
  });

  if (!workshop) notFound();
  if (workshop.status !== "VERIFIED" && !user.isPlatformAdmin && user.workshopId !== workshop.id) {
    notFound();
  }

  const grouped = workshop.capabilities.reduce<Record<string, typeof workshop.capabilities>>(
    (acc, c) => {
      (acc[c.capability.category] ??= []).push(c);
      return acc;
    },
    {},
  );

  const awarded = await prisma.quote.count({ where: { workshopId: workshop.id, status: "AWARDED" } });
  const isMine = user.workshopId === workshop.id;

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            {workshop.status === "VERIFIED" ? (
              <Badge tone="green">
                <ShieldIcon className="size-3" />
                Taller verificado
              </Badge>
            ) : (
              <Badge tone="amber">
                {WORKSHOP_STATUS_LABEL[workshop.status as WorkshopStatus]}
              </Badge>
            )}
            {workshop.acceptsNdaWork && <Badge>Acepta trabajo bajo NDA</Badge>}
            {workshop.itarRegistered && <Badge tone="red">Registro ITAR</Badge>}
          </>
        }
        title={workshop.tradeName}
        description={`${workshop.legalName} · ${workshop.city}, ${workshop.state}`}
        action={
          isMine ? (
            <LinkButton href="/mi-taller" variant="outline">
              Editar mi taller
            </LinkButton>
          ) : (
            <LinkButton href="/solicitudes/nueva" variant="accent">
              Pedirle cotización
            </LinkButton>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {workshop.description && (
            <Card>
              <CardBody>
                <p className="text-sm leading-relaxed text-steel-700">{workshop.description}</p>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Capacidades ({workshop.capabilities.length})</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              {Object.entries(grouped).map(([category, caps]) => (
                <div key={category}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-steel-500">
                    {CAPABILITY_CATEGORY_LABEL[category as CapabilityCategory] ?? category}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {caps.map((c) => (
                      <Badge key={c.id} tone={c.isPrimary ? "dark" : "neutral"}>
                        {c.capability.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          {workshop.equipment.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Equipo ({workshop.equipment.length})</CardTitle>
              </CardHeader>
              <CardBody className="p-0">
                <ul className="divide-y divide-steel-100">
                  {workshop.equipment.map((e) => (
                    <li key={e.id} className="px-5 py-3">
                      <p className="text-sm font-medium text-steel-900">
                        {e.name}
                        {e.quantity > 1 && (
                          <span className="ml-2 font-mono text-xs text-steel-500">×{e.quantity}</span>
                        )}
                      </p>
                      <p className="text-xs text-steel-500">
                        {EQUIPMENT_CATEGORY_LABEL[e.category as EquipmentCategory] ?? e.category}
                        {e.brand && ` · ${e.brand}`}
                        {e.model && ` ${e.model}`}
                      </p>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )}

          {workshop.materials.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Materiales que trabaja</CardTitle>
              </CardHeader>
              <CardBody className="flex flex-wrap gap-1.5">
                {workshop.materials.map((m) => (
                  <Badge key={m.id}>{m.material.name}</Badge>
                ))}
              </CardBody>
            </Card>
          )}
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Ficha</CardTitle>
            </CardHeader>
            <CardBody>
              <dl>
                <DataRow label="Razón social">{workshop.legalName}</DataRow>
                {workshop.rfc && (
                  <DataRow label="RFC">
                    <span className="font-mono">{workshop.rfc}</span>
                  </DataRow>
                )}
                <DataRow label="Ciudad">
                  {workshop.city}, {workshop.state}
                </DataRow>
                {workshop.employeeCount && (
                  <DataRow label="Tamaño">
                    {COMPANY_SIZE_LABEL[workshop.employeeCount as CompanySize] ??
                      workshop.employeeCount}
                  </DataRow>
                )}
                {workshop.foundedYear && <DataRow label="Fundado">{workshop.foundedYear}</DataRow>}
                {workshop.avgLeadTimeDays && (
                  <DataRow label="Lead time típico">{workshop.avgLeadTimeDays} días</DataRow>
                )}
                <DataRow label="Cotizaciones enviadas">{workshop._count.quotes}</DataRow>
                <DataRow label="Adjudicaciones ganadas">{awarded}</DataRow>
                <DataRow label="Proyectos publicados">{workshop._count.buyerRfqs}</DataRow>
                {workshop.verifiedAt && (
                  <DataRow label="Verificado el">{formatDate(workshop.verifiedAt)}</DataRow>
                )}
              </dl>
            </CardBody>
          </Card>

          {workshop.certifications.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Certificaciones</CardTitle>
              </CardHeader>
              <CardBody>
                <ul className="space-y-2">
                  {workshop.certifications.map((c) => (
                    <li key={c.id} className="flex items-start justify-between gap-2 text-sm">
                      <span className="text-steel-800">{c.certification.name}</span>
                      {c.verifiedAt ? (
                        <Badge tone="green">Verificada</Badge>
                      ) : (
                        <Badge tone="neutral">Declarada</Badge>
                      )}
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Contacto</CardTitle>
            </CardHeader>
            <CardBody className="space-y-2 text-sm">
              {workshop.phone && <p className="text-steel-700">{workshop.phone}</p>}
              {workshop.contactEmail && (
                <a href={`mailto:${workshop.contactEmail}`} className="block text-amber-brand underline underline-offset-4">
                  {workshop.contactEmail}
                </a>
              )}
              {workshop.website && (
                <Link
                  href={workshop.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-amber-brand underline underline-offset-4"
                >
                  {workshop.website}
                </Link>
              )}
              <p className="pt-2 text-xs text-steel-500">
                Para trabajo confidencial, usa la plataforma: así queda constancia del NDA y del
                acceso a los planos.
              </p>
            </CardBody>
          </Card>
        </aside>
      </div>
    </>
  );
}
