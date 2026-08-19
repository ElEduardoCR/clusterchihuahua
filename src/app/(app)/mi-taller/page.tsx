import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  DataRow,
  EmptyState,
  LinkButton,
  PageHeader,
  ShieldIcon,
} from "@/components/ui";
import { formatDate, formatDateTime } from "@/lib/format";
import { USER_ROLE_LABEL, WORKSHOP_STATUS_LABEL, type UserRole, type WorkshopStatus } from "@/lib/enums";

export const metadata = { title: "Mi taller" };

export default async function MyWorkshopPage() {
  const user = await requireUser();
  if (!user.workshopId) {
    return (
      <EmptyState
        title="Aún no registras tu taller"
        action={<LinkButton href="/registro/taller">Registrar taller</LinkButton>}
      />
    );
  }

  const workshopId = user.workshopId;
  const [workshop, myObligations, obligationsToMe, team] = await Promise.all([
    prisma.workshop.findUniqueOrThrow({
      where: { id: workshopId },
      include: {
        capabilities: { include: { capability: true } },
        certifications: { include: { certification: true } },
      },
    }),
    // NDAs que mi taller firmó: obligaciones vigentes que asumí.
    prisma.ndaAcceptance.findMany({
      where: { workshopId },
      orderBy: { acceptedAt: "desc" },
      include: {
        rfq: {
          select: {
            folio: true,
            title: true,
            kind: true,
            exportControlRegime: true,
            buyerWorkshop: { select: { tradeName: true, legalName: true } },
          },
        },
      },
    }),
    // NDAs que otros firmaron conmigo: quién tiene acceso a mi información.
    prisma.ndaAcceptance.findMany({
      where: { rfq: { buyerWorkshopId: workshopId } },
      orderBy: { acceptedAt: "desc" },
      include: {
        rfq: { select: { folio: true, title: true, kind: true } },
        workshop: { select: { tradeName: true, slug: true } },
      },
    }),
    prisma.user.findMany({
      where: { workshopId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        jobTitle: true,
        role: true,
        canSignLegal: true,
        lastLoginAt: true,
      },
    }),
  ]);

  const now = new Date();

  return (
    <>
      <PageHeader
        eyebrow={
          <Badge tone={workshop.status === "VERIFIED" ? "green" : "amber"}>
            {workshop.status === "VERIFIED" && <ShieldIcon className="size-3" />}
            {WORKSHOP_STATUS_LABEL[workshop.status as WorkshopStatus]}
          </Badge>
        }
        title={workshop.tradeName}
        description={workshop.legalName}
        action={
          <LinkButton href={`/talleres/${workshop.slug}`} variant="outline">
            Ver mi perfil público
          </LinkButton>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card className="border-amber-300">
            <CardHeader className="border-amber-200 bg-amber-50">
              <CardTitle className="text-amber-900">
                Obligaciones de confidencialidad que asumimos ({myObligations.length})
              </CardTitle>
            </CardHeader>
            <CardBody className="p-0">
              {myObligations.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-steel-500">
                  Tu taller no ha firmado ningún NDA en la plataforma.
                </p>
              ) : (
                <ul className="divide-y divide-steel-100">
                  {myObligations.map((a) => {
                    const expired = a.expiresAt ? a.expiresAt < now : false;
                    return (
                      <li key={a.id} className="px-5 py-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link
                            href={`/nda/${a.rfq.folio}`}
                            className="text-sm font-medium text-steel-900 underline underline-offset-4"
                          >
                            {a.rfq.title}
                          </Link>
                          <Badge tone={expired ? "neutral" : "amber"}>
                            {expired ? "Vencido" : "Vigente"}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-steel-500">
                          <span className="font-mono">{a.rfq.folio}</span> · Frente a{" "}
                          {a.rfq.buyerWorkshop.legalName}
                        </p>
                        <p className="mt-1 text-xs text-steel-600">
                          Firmó {a.signerName} ({a.signerTitle}) el {formatDate(a.acceptedAt)} ·
                          vigente hasta {formatDate(a.expiresAt)}
                        </p>
                        {a.rfq.exportControlRegime !== "NONE" && (
                          <Badge tone="red" className="mt-2">
                            Control de exportación: {a.rfq.exportControlRegime}
                          </Badge>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                Quién tiene acceso a nuestra información ({obligationsToMe.length})
              </CardTitle>
            </CardHeader>
            <CardBody className="p-0">
              {obligationsToMe.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-steel-500">
                  Nadie ha firmado un NDA sobre tus proyectos todavía.
                </p>
              ) : (
                <ul className="divide-y divide-steel-100">
                  {obligationsToMe.map((a) => (
                    <li key={a.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/talleres/${a.workshop.slug}`}
                          className="text-sm font-medium text-steel-900 underline underline-offset-4"
                        >
                          {a.workshopLegalName}
                        </Link>
                        <span className="font-mono text-xs text-steel-500">{a.rfq.folio}</span>
                      </div>
                      <p className="mt-1 text-xs text-steel-600">
                        {a.rfq.title} · firmó {a.signerName} el {formatDateTime(a.acceptedAt)}
                      </p>
                      <p className="mt-1 font-mono text-xs text-steel-400">
                        SHA-256 {a.documentHash.slice(0, 24)}…
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Equipo ({team.length})</CardTitle>
            </CardHeader>
            <CardBody className="p-0">
              <ul className="divide-y divide-steel-100">
                {team.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                    <div>
                      <p className="text-sm font-medium text-steel-900">
                        {m.firstName} {m.lastName}
                      </p>
                      <p className="text-xs text-steel-500">
                        {m.email}
                        {m.jobTitle ? ` · ${m.jobTitle}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {m.canSignLegal && <Badge tone="blue">Puede firmar NDA</Badge>}
                      <Badge>{USER_ROLE_LABEL[m.role as UserRole] ?? m.role}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Datos del taller</CardTitle>
            </CardHeader>
            <CardBody>
              <dl>
                <DataRow label="Razón social">{workshop.legalName}</DataRow>
                <DataRow label="RFC">
                  <span className="font-mono">{workshop.rfc ?? "Sin registrar"}</span>
                </DataRow>
                <DataRow label="Ciudad">
                  {workshop.city}, {workshop.state}
                </DataRow>
                <DataRow label="Capacidades">{workshop.capabilities.length}</DataRow>
                <DataRow label="Certificaciones">{workshop.certifications.length}</DataRow>
                <DataRow label="Acepta trabajo con NDA">
                  {workshop.acceptsNdaWork ? "Sí" : "No"}
                </DataRow>
                <DataRow label="Conoce ITAR / EAR">
                  {workshop.exportControlAware ? "Sí" : "No"}
                </DataRow>
              </dl>
              {!workshop.rfc && (
                <p className="mt-3 rounded border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                  Sin RFC registrado no podrás firmar convenios de confidencialidad: es lo que
                  identifica a la persona moral que se obliga. Lo pediremos al firmar.
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recordatorio</CardTitle>
            </CardHeader>
            <CardBody>
              <p className="text-sm text-steel-600">
                Los NDA que firma tu taller obligan a la empresa, no a la persona que hizo clic.
                Mantén controlado quién de tu equipo tiene la marca <em>Puede firmar NDA</em>.
              </p>
              <Link
                href="/legal/confidencialidad"
                className="mt-3 inline-block text-sm font-medium text-amber-brand underline underline-offset-4"
              >
                Cómo funciona la confidencialidad aquí
              </Link>
            </CardBody>
          </Card>
        </aside>
      </div>
    </>
  );
}
