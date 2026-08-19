import Link from "next/link";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-steel-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded bg-steel-900 font-mono text-sm font-bold text-amber-brand">
              CH
            </span>
            <span className="text-sm font-semibold text-steel-900">Clúster de Manufactura de Chihuahua</span>
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-12">
        <div className="w-full max-w-lg">
          <h1 className="text-2xl font-semibold tracking-tight text-steel-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-steel-600">{subtitle}</p>}
          <div className="mt-6 rounded-lg border border-steel-200 bg-white p-6 shadow-sm">{children}</div>
          {footer && <div className="mt-4 text-center text-sm text-steel-600">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
