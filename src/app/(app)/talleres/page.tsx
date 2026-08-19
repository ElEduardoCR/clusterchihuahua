import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { workshopDirectoryFilter } from "@/lib/access";
import { Badge, Card, EmptyState, PageHeader, ShieldIcon } from "@/components/ui";
import { DirectoryFilters } from "@/components/directory-filters";
import {
  CAPABILITY_CATEGORY_LABEL,
  COMPANY_SIZE_LABEL,
  type CapabilityCategory,
  type CompanySize,
} from "@/lib/enums";

export const metadata = { title: "Directorio de talleres" };

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoria?: string; ciudad?: string; nda?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;

  const where: Prisma.WorkshopWhereInput = {
    ...workshopDirectoryFilter(user),
    AND: [
      sp.ciudad ? { city: sp.ciudad } : {},
      sp.nda === "si" ? { acceptsNdaWork: true } : {},
      sp.categoria
        ? { capabilities: { some: { capability: { category: sp.categoria } } } }
        : {},
      sp.q
        ? {
            OR: [
              { tradeName: { contains: sp.q } },
              { legalName: { contains: sp.q } },
              { description: { contains: sp.q } },
              { capabilities: { some: { capability: { name: { contains: sp.q } } } } },
            ],
          }
        : {},
    ],
  };

  const [workshops, categories, cities] = await Promise.all([
    prisma.workshop.findMany({
      where,
      orderBy: [{ status: "asc" }, { tradeName: "asc" }],
      include: {
        capabilities: { include: { capability: true }, take: 6 },
        certifications: { include: { certification: true } },
        _count: { select: { quotes: true, capabilities: true } },
      },
    }),
    prisma.capability.groupBy({ by: ["category"] }),
    prisma.workshop.groupBy({ by: ["city"], where: { status: "VERIFIED" } }),
  ]);

  return (
    <>
      <PageHeader
        title="Directorio de talleres"
        description="Busca por proceso, ciudad o certificación. Todos los talleres listados están verificados por la coordinación del clúster."
      />

      <Card className="mb-6 p-4">
        <DirectoryFilters
          categories={categories.map((c) => ({
            value: c.category,
            label: CAPABILITY_CATEGORY_LABEL[c.category as CapabilityCategory] ?? c.category,
          }))}
          cities={cities.map((c) => c.city)}
          defaults={sp}
        />
      </Card>

      {workshops.length === 0 ? (
        <EmptyState
          title="Sin resultados"
          description="Prueba con otro proceso o quita filtros."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {workshops.map((w) => (
            <Card key={w.id} className="transition-colors hover:border-steel-400">
              <Link href={`/talleres/${w.slug}`} className="block p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-medium text-steel-900">{w.tradeName}</h2>
                    <p className="mt-0.5 text-xs text-steel-500">
                      {w.city}, {w.state}
                      {w.employeeCount &&
                        ` · ${COMPANY_SIZE_LABEL[w.employeeCount as CompanySize] ?? w.employeeCount}`}
                    </p>
                  </div>
                  {w.status === "VERIFIED" ? (
                    <Badge tone="green">
                      <ShieldIcon className="size-3" />
                      Verificado
                    </Badge>
                  ) : (
                    <Badge tone="amber">Pendiente</Badge>
                  )}
                </div>

                {w.description && (
                  <p className="mt-3 line-clamp-2 text-sm text-steel-600">{w.description}</p>
                )}

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {w.capabilities.slice(0, 4).map((c) => (
                    <Badge key={c.id}>{c.capability.name}</Badge>
                  ))}
                  {w._count.capabilities > 4 && (
                    <Badge tone="neutral">+{w._count.capabilities - 4}</Badge>
                  )}
                </div>

                {w.certifications.length > 0 && (
                  <p className="mt-3 border-t border-steel-100 pt-3 text-xs text-steel-500">
                    {w.certifications.map((c) => c.certification.name).join(" · ")}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  {w.acceptsNdaWork && <span className="text-steel-500">Acepta trabajo bajo NDA</span>}
                  {w.itarRegistered && <Badge tone="red">Registro ITAR</Badge>}
                </div>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
