import { readFile } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/lib/markdown";

const DOCS: Record<string, { title: string }> = {
  confidencialidad: { title: "Política de confidencialidad" },
  terminos: { title: "Términos de uso" },
  privacidad: { title: "Aviso de privacidad" },
};

export function generateStaticParams() {
  return Object.keys(DOCS).map((documento) => ({ documento }));
}

export async function generateMetadata({ params }: { params: Promise<{ documento: string }> }) {
  const { documento } = await params;
  return { title: DOCS[documento]?.title ?? "Legal" };
}

export default async function LegalPage({ params }: { params: Promise<{ documento: string }> }) {
  const { documento } = await params;
  if (!DOCS[documento]) notFound();

  const source = await readFile(
    path.join(process.cwd(), "content", "legal", `${documento}.md`),
    "utf-8",
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-steel-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded bg-steel-900 font-mono text-sm font-bold text-amber-brand">
              CH
            </span>
            <span className="text-sm font-semibold text-steel-900">
              Clúster de Manufactura de Chihuahua
            </span>
          </Link>
          <nav className="flex gap-4 text-sm text-steel-600">
            {Object.entries(DOCS).map(([slug, d]) => (
              <Link
                key={slug}
                href={`/legal/${slug}`}
                className={slug === documento ? "font-medium text-steel-900" : "hover:text-steel-900"}
              >
                {d.title}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <article className="rounded-lg border border-steel-200 bg-white px-8 py-8">
          <Markdown source={source} className="text-steel-800" />
        </article>
        <p className="mt-6 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Este documento es la base operativa del clúster y debe ser revisado y validado por un
          abogado antes de la puesta en producción. No constituye asesoría jurídica.
        </p>
      </main>
    </div>
  );
}
