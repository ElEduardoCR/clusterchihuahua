import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

/**
 * El proxy (antes middleware) corre en runtime edge, donde Prisma no está
 * disponible: aquí
 * solo se verifica la firma y vigencia del token. La validación completa
 * (sesión revocada, usuario desactivado) ocurre en `getCurrentUser()` del lado
 * del servidor, que es quien realmente autoriza cada página.
 */
const PROTECTED = [
  "/panel",
  "/licitaciones",
  "/solicitudes",
  "/cotizaciones",
  "/talleres",
  "/mi-taller",
  "/nda",
  "/notificaciones",
];

const PUBLIC_PREFIXES = ["/licitaciones/publicas"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) return NextResponse.next();
  if (!PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    const url = new URL("/ingresar", request.url);
    url.searchParams.set("siguiente", pathname);
    return NextResponse.redirect(url);
  }

  return verifySessionToken(token).then((claims) => {
    if (claims) return NextResponse.next();
    const url = new URL("/ingresar", request.url);
    url.searchParams.set("siguiente", pathname);
    const res = NextResponse.redirect(url);
    res.cookies.delete(SESSION_COOKIE);
    return res;
  });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
