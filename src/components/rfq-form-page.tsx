import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireWorkshopUser } from "@/lib/auth";
import { PageHeader, Card, CardBody } from "@/components/ui";
import { RfqForm } from "@/components/rfq-form";

export async function RfqFormPage({ kind }: { kind: "TENDER" | "DIRECT" }) {
  const user = await requireWorkshopUser();
  const isTender = kind === "TENDER";

  if (user.workshop?.status !== "VERIFIED") {
    return (
      <>
        <PageHeader title={isTender ? "Publicar licitación" : "Pedir cotización"} />
        <Card className="border-amber-300">
          <CardBody className="text-center">
            <p className="font-medium text-amber-900">Tu taller aún no está verificado</p>
            <p className="mt-1 text-sm text-amber-800">
              La coordinación del clúster verifica cada taller antes de habilitarlo para publicar.
              Es lo que sostiene la confianza para compartir planos entre talleres.
            </p>
          </CardBody>
        </Card>
      </>
    );
  }

  const [capabilities, workshops, ndaTemplates] = await Promise.all([
    prisma.capability.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.workshop.findMany({
      where: { status: "VERIFIED", id: { not: user.workshopId }, acceptsRfq: true },
      orderBy: { tradeName: "asc" },
      select: { id: true, tradeName: true, city: true },
    }),
    prisma.ndaTemplate.findMany({
      where: {
        isActive: true,
        OR: [{ isPlatformDefault: true }, { workshopId: user.workshopId }],
      },
      orderBy: [{ isPlatformDefault: "desc" }, { version: "desc" }],
      select: { id: true, name: true, version: true, isPlatformDefault: true },
    }),
  ]);

  if (ndaTemplates.length === 0) redirect("/panel");

  return (
    <>
      <PageHeader
        title={isTender ? "Publicar licitación" : "Pedir cotización directa"}
        description={
          isTender
            ? "Se publica al clúster. Los talleres verificados podrán participar; si marcas NDA, verán solo el resumen hasta firmarlo."
            : "Va únicamente a los talleres que elijas. Nadie más la ve."
        }
      />
      <RfqForm
        kind={kind}
        capabilities={capabilities}
        workshops={workshops}
        ndaTemplates={ndaTemplates}
      />
    </>
  );
}
