import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { Badge } from "@/components/ui";
import { NavLink } from "@/components/nav-link";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const unread = await prisma.notification.count({
    where: { userId: user.id, readAt: null },
  });

  const nav = [
    { href: "/panel", label: "Panel" },
    { href: "/licitaciones", label: "Licitaciones" },
    { href: "/solicitudes", label: "Solicitudes" },
    { href: "/cotizaciones", label: "Mis cotizaciones" },
    { href: "/talleres", label: "Directorio" },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-steel-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3">
          <Link href="/panel" className="flex shrink-0 items-center gap-2">
            <span className="grid size-8 place-items-center rounded bg-steel-900 font-mono text-sm font-bold text-amber-brand">
              CH
            </span>
            <span className="hidden text-sm font-semibold text-steel-900 sm:block">
              Clúster de Manufactura
            </span>
          </Link>

          <nav className="flex flex-1 items-center gap-1 overflow-x-auto">
            {nav.map((item) => (
              <NavLink key={item.href} href={item.href}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/notificaciones"
              className="relative rounded p-2 text-steel-600 hover:bg-steel-100"
              aria-label="Notificaciones"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" className="size-5" aria-hidden>
                <path d="M10 2a6 6 0 0 0-6 6v3.586l-.707.707A1 1 0 0 0 4 14h12a1 1 0 0 0 .707-1.707L16 11.586V8a6 6 0 0 0-6-6ZM8 16a2 2 0 1 0 4 0H8Z" />
              </svg>
              {unread > 0 && (
                <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-amber-brand px-1 font-mono text-[10px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>

            <Link
              href="/mi-taller"
              className="hidden max-w-40 truncate text-right text-xs leading-tight text-steel-600 hover:text-steel-900 md:block"
            >
              <span className="block font-medium text-steel-900">{user.fullName}</span>
              <span className="block truncate">{user.workshop?.tradeName ?? "Sin taller"}</span>
            </Link>

            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded px-2 py-1 text-xs text-steel-500 hover:bg-steel-100 hover:text-steel-900"
              >
                Salir
              </button>
            </form>
          </div>
        </div>

        {user.workshop && user.workshop.status !== "VERIFIED" && (
          <div className="border-t border-amber-300 bg-amber-50 px-4 py-2">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 text-sm text-amber-900">
              <Badge tone="amber">Verificación pendiente</Badge>
              <span>
                Puedes explorar el clúster, pero para publicar, cotizar o firmar NDA la coordinación
                debe verificar tu taller.
              </span>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">{children}</main>

      <footer className="border-t border-steel-200 bg-white py-5">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 px-4 text-xs text-steel-500">
          <span>Clúster de Manufactura de Chihuahua</span>
          <nav className="flex gap-4">
            <Link href="/legal/confidencialidad">Confidencialidad</Link>
            <Link href="/legal/terminos">Términos</Link>
            <Link href="/legal/privacidad">Privacidad</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
