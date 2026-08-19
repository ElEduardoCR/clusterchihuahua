import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/auth";
import { RfqCard } from "@/components/rfq-card";
import { EmptyState, LinkButton, PageHeader, Card } from "@/components/ui";
import { CAPABILITY_CATEGORY_LABEL, type CapabilityCategory } from "@/lib/enums";
import { RfqFilters } from "@/components/rfq-filters";

export type RfqListSearchParams = {
  q?: string;
  categoria?: string;
  nda?: string;
  estado?: string;
  ambito?: string;
};

/**
 * Tablero compartido por licitaciones (kind = TENDER) y solicitudes directas
 * (kind = DIRECT). En ambos casos la consulta respeta la visibilidad: un taller
 * solo ve licitaciones publicas o aquello a lo que fue invitado.
 */
export async function RfqList({
  kind,
  user,
  searchParams,
}: {
  kind: "TENDER" | "DIRECT";
  user: CurrentUser;
  searchParams: RfqListSearchParams;
}) {
  const workshopId = user.workshopId;
  const isTender = kind === "TENDER";
  const base = isTender ? "licitaciones" : "solicitudes";
  const ambito = searchParams.ambito ?? "abiertas";

  const visibilityFilter: Prisma.RfqWhereInput = workshopId
    ? {
        OR: [
          { buyerWorkshopId: workshopId },
          ...(isTender ? [{ visibility: "PUBLIC" as const }] : []),
          { invitations: { some: { workshopId } } },
        ],
      }
    : { visibility: "PUBLIC" };

  const where: Prisma.RfqWhereInput = {
    kind,
    status: { not: "DRAFT" },
    AND: [
      visibilityFilter,
      ambito === "mias" && workshopId ? { buyerWorkshopId: workshopId } : {},
      ambito === "participo" && workshopId
        ? {
            OR: [
              { invitations: { some: { workshopId } } },
              { quotes: { some: { workshopId } } },
              { ndaAcceptances: { some: { workshopId } } },
            ],
          }
        : {},
      ambito === "abiertas" ? { status: "PUBLISHED" } : {},
      searchParams.estado ? { status: searchParams.estado } : {},
      searchParams.nda === "si" ? { requiresNda: true } : {},
      searchParams.nda === "no" ? { requiresNda: false } : {},
      searchParams.categoria
        ? { capabilities: { some: { capability: { category: searchParams.categoria } } } }
        : {},
      searchParams.q
        ? {
            OR: [
              { title: { contains: searchParams.q } },
              { publicSummary: { contains: searchParams.q } },
              { folio: { contains: searchParams.q } },
              { processType: { contains: searchParams.q } },
            ],
          }
        : {},
    ],
  };

  const rfqs = await prisma.rfq.findMany({
    where,
    orderBy: [{ status: "asc" }, { publishedAt: "desc" }],
    take: 60,
    include: {
      buyerWorkshop: { select: { tradeName: true, city: true, slug: true } },
      _count: { select: { quotes: true } },
      ndaAcceptances: workshopId ? { where: { workshopId }, select: { id: true } } : false,
    },
  });

  const categories = await prisma.capability.groupBy({ by: ["category"] });

  return (
    <>
      <PageHeader
        title={isTender ? "Licitaciones" : "Solicitudes directas"}
        description={
          isTender
            ? "Proyectos publicados al clúster. Cualquier taller verificado puede participar; los que exigen NDA lo indican desde aquí."
            : "Cotizaciones pedidas taller a taller. Solo aparecen las tuyas y aquellas a las que te invitaron."
        }
        action={
          <LinkButton href={`/${base}/nueva`} variant="accent">
            {isTender ? "Publicar licitación" : "Pedir cotización"}
          </LinkButton>
        }
      />

      <Card className="mb-6 p-4">
        <RfqFilters
          base={base}
          categories={categories.map((c) => ({
            value: c.category,
            label: CAPABILITY_CATEGORY_LABEL[c.category as CapabilityCategory] ?? c.category,
          }))}
          defaults={searchParams}
        />
      </Card>

      {rfqs.length === 0 ? (
        <EmptyState
          title="No hay resultados con estos filtros"
          description={
            isTender
              ? "Prueba quitar filtros o revisa más tarde: las licitaciones se publican a lo largo de la semana."
              : "Cuando otro taller te invite a cotizar, aparecerá aquí."
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rfqs.map((r) => (
            <RfqCard
              key={r.id}
              rfq={{
                ...r,
                ndaSigned: Array.isArray(r.ndaAcceptances) && r.ndaAcceptances.length > 0,
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}
