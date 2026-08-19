import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Badge, LinkButton, Card, ShieldIcon, LockIcon } from "@/components/ui";
import { formatDate, timeLeft } from "@/lib/format";
import { CAPABILITY_CATEGORY_LABEL, type CapabilityCategory } from "@/lib/enums";

export default async function LandingPage() {
  const user = await getCurrentUser();

  const [workshopCount, openTenders, capabilityGroups, recentTenders] = await Promise.all([
    prisma.workshop.count({ where: { status: "VERIFIED" } }),
    prisma.rfq.count({
      where: { kind: "TENDER", status: "PUBLISHED", visibility: "PUBLIC" },
    }),
    prisma.capability.groupBy({ by: ["category"], _count: true }),
    prisma.rfq.findMany({
      where: { kind: "TENDER", status: "PUBLISHED", visibility: "PUBLIC" },
      orderBy: { publishedAt: "desc" },
      take: 3,
      select: {
        folio: true,
        title: true,
        publicSummary: true,
        requiresNda: true,
        closesAt: true,
        processType: true,
        buyerWorkshop: { select: { city: true } },
      },
    }),
  ]);

  return (
    <>
      <header className="border-b border-steel-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded bg-steel-900 font-mono text-sm font-bold text-amber-brand">
              CH
            </span>
            <span className="text-sm font-semibold leading-tight text-steel-900">
              Clúster de Manufactura
              <span className="block text-xs font-normal text-steel-500">Chihuahua</span>
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            {user ? (
              <LinkButton href="/panel" size="sm">
                Ir al panel
              </LinkButton>
            ) : (
              <>
                <LinkButton href="/ingresar" variant="ghost" size="sm">
                  Ingresar
                </LinkButton>
                <LinkButton href="/registro" variant="accent" size="sm">
                  Registrar taller
                </LinkButton>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="border-b border-steel-200 bg-steel-900 text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-[1.2fr_1fr] md:py-20">
            <div>
              <Badge tone="amber" className="mb-4">
                Red B2B taller a taller
              </Badge>
              <h1 className="text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
                El trabajo que no te cabe,
                <span className="text-amber-brand"> lo hace otro taller de Chihuahua.</span>
              </h1>
              <p className="mt-5 max-w-xl text-steel-300">
                Maquinado CNC, soldadura, automatización, lámina, acabados y metrología. Pide
                cotizaciones directas, publica licitaciones abiertas al clúster y protege lo
                confidencial con NDA firmado antes de mostrar un solo plano.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <LinkButton href="/registro" variant="accent" size="lg">
                  Registrar mi taller
                </LinkButton>
                <LinkButton
                  href="/licitaciones"
                  size="lg"
                  className="border border-steel-600 bg-transparent text-white hover:bg-steel-800"
                >
                  Ver licitaciones abiertas
                </LinkButton>
              </div>
              <dl className="mt-10 flex flex-wrap gap-8">
                <div>
                  <dt className="text-xs uppercase tracking-wide text-steel-400">Talleres verificados</dt>
                  <dd className="font-mono text-2xl font-semibold text-white">{workshopCount}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-steel-400">Licitaciones abiertas</dt>
                  <dd className="font-mono text-2xl font-semibold text-white">{openTenders}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wide text-steel-400">Procesos catalogados</dt>
                  <dd className="font-mono text-2xl font-semibold text-white">
                    {capabilityGroups.reduce((n, g) => n + g._count, 0)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-steel-700 bg-steel-800 p-6">
              <div className="mb-3 flex items-center gap-2 text-amber-brand">
                <ShieldIcon />
                <h2 className="text-sm font-semibold uppercase tracking-wide">
                  Confidencialidad de serie
                </h2>
              </div>
              <p className="text-sm text-steel-300">
                Cuando una pieza va bajo NDA, la plataforma lo dice desde el aviso público. Nadie ve
                planos, modelos ni tolerancias hasta que su taller acepta el convenio y queda el
                registro de quién firmó, cuándo y desde dónde.
              </p>
              <ul className="mt-5 space-y-3 text-sm text-steel-200">
                {[
                  "El aviso de NDA es visible antes de invertir tiempo",
                  "Texto íntegro a la vista antes de aceptar",
                  "Sello SHA-256 del documento exacto que se firmó",
                  "Bitácora de cada descarga de material protegido",
                ].map((t) => (
                  <li key={t} className="flex gap-2">
                    <span className="mt-0.5 text-amber-brand">▸</span>
                    {t}
                  </li>
                ))}
              </ul>
              <Link
                href="/legal/confidencialidad"
                className="mt-5 inline-block text-sm font-medium text-amber-brand underline underline-offset-4"
              >
                Cómo funciona el NDA y en qué ley se apoya
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-xl font-semibold text-steel-900">Capacidades del clúster</h2>
          <p className="mt-1 text-sm text-steel-600">
            Busca por proceso, no por nombre de empresa. Así se encuentra quién puede hacer la pieza.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {capabilityGroups.map((g) => (
              <Link
                key={g.category}
                href={`/talleres?categoria=${g.category}`}
                className="rounded-lg border border-steel-200 bg-white p-4 transition-colors hover:border-amber-brand"
              >
                <p className="font-medium text-steel-900">
                  {CAPABILITY_CATEGORY_LABEL[g.category as CapabilityCategory] ?? g.category}
                </p>
                <p className="mt-1 text-sm text-steel-500">{g._count} procesos</p>
              </Link>
            ))}
          </div>
        </section>

        {recentTenders.length > 0 && (
          <section className="border-t border-steel-200 bg-white">
            <div className="mx-auto max-w-6xl px-4 py-14">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-steel-900">Licitaciones abiertas</h2>
                  <p className="mt-1 text-sm text-steel-600">
                    Publicadas por talleres del clúster. Ingresa para participar.
                  </p>
                </div>
                <LinkButton href="/licitaciones" variant="outline" size="sm">
                  Ver todas
                </LinkButton>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {recentTenders.map((t) => (
                  <Card key={t.folio} className="flex flex-col p-5">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-steel-500">{t.folio}</span>
                      {t.requiresNda && (
                        <Badge tone="amber">
                          <LockIcon className="size-3" />
                          NDA
                        </Badge>
                      )}
                    </div>
                    <h3 className="font-medium text-steel-900">{t.title}</h3>
                    <p className="mt-2 line-clamp-3 flex-1 text-sm text-steel-600">
                      {t.publicSummary}
                    </p>
                    <div className="mt-4 flex items-center justify-between text-xs text-steel-500">
                      <span>{t.buyerWorkshop.city}</span>
                      <span className="font-medium text-amber-brand">{timeLeft(t.closesAt)}</span>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="border-t border-steel-200 bg-steel-100">
          <div className="mx-auto max-w-6xl px-4 py-14">
            <h2 className="text-xl font-semibold text-steel-900">Cómo funciona</h2>
            <ol className="mt-6 grid gap-6 md:grid-cols-4">
              {[
                {
                  n: "01",
                  t: "Registra tu taller",
                  d: "Capacidades, equipo, certificaciones y ciudad. La coordinación verifica antes de habilitarte.",
                },
                {
                  n: "02",
                  t: "Publica o busca",
                  d: "Pide cotización directa a talleres puntuales, o abre una licitación a todo el clúster.",
                },
                {
                  n: "03",
                  t: "Firma el NDA si aplica",
                  d: "Si el proyecto es confidencial, lo sabes desde el aviso. Firmas y se abre el detalle técnico.",
                },
                {
                  n: "04",
                  t: "Cotiza y adjudica",
                  d: "Propuestas comparables lado a lado, con criterios de evaluación publicados.",
                },
              ].map((s) => (
                <li key={s.n}>
                  <span className="font-mono text-sm font-semibold text-amber-brand">{s.n}</span>
                  <h3 className="mt-1 font-medium text-steel-900">{s.t}</h3>
                  <p className="mt-1 text-sm text-steel-600">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-steel-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-steel-500">
          <p>Clúster de Manufactura de Chihuahua · {formatDate(new Date())}</p>
          <nav className="flex flex-wrap gap-4">
            <Link href="/legal/terminos" className="hover:text-steel-900">
              Términos de uso
            </Link>
            <Link href="/legal/privacidad" className="hover:text-steel-900">
              Aviso de privacidad
            </Link>
            <Link href="/legal/confidencialidad" className="hover:text-steel-900">
              Política de confidencialidad
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
