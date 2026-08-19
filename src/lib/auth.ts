import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { sha256, randomToken } from "@/lib/crypto";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/session";

export type CurrentUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  jobTitle: string | null;
  role: string;
  canSignLegal: boolean;
  isPlatformAdmin: boolean;
  workshopId: string | null;
  workshop: {
    id: string;
    slug: string;
    tradeName: string;
    legalName: string;
    rfc: string | null;
    status: string;
  } | null;
};

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/** Datos de la petición que se guardan como evidencia en firmas y auditoría. */
export async function requestContext(): Promise<{ ipAddress: string | null; userAgent: string | null }> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return {
    ipAddress: forwarded?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null,
    userAgent: h.get("user-agent"),
  };
}

export async function createSession(userId: string): Promise<void> {
  const { ipAddress, userAgent } = await requestContext();
  const rawToken = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  const session = await prisma.session.create({
    data: { userId, tokenHash: sha256(rawToken), ipAddress, userAgent, expiresAt },
  });

  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  await prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });

  const jwt = await signSessionToken({
    sub: user.id,
    sid: session.id,
    wid: user.workshopId,
    rol: user.role,
    adm: user.isPlatformAdmin,
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, jwt, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const claims = await verifySessionToken(token);
    if (claims) {
      await prisma.session.updateMany({
        where: { id: claims.sid, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  }
  store.delete(SESSION_COOKIE);
}

/** Sesión actual con validación completa contra la base (revocación incluida). */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const claims = await verifySessionToken(token);
  if (!claims) return null;

  const session = await prisma.session.findUnique({
    where: { id: claims.sid },
    include: { user: { include: { workshop: true } } },
  });

  if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
  if (!session.user.isActive) return null;

  const u = session.user;
  return {
    id: u.id,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    fullName: `${u.firstName} ${u.lastName}`.trim(),
    jobTitle: u.jobTitle,
    role: u.role,
    canSignLegal: u.canSignLegal,
    isPlatformAdmin: u.isPlatformAdmin,
    workshopId: u.workshopId,
    workshop: u.workshop
      ? {
          id: u.workshop.id,
          slug: u.workshop.slug,
          tradeName: u.workshop.tradeName,
          legalName: u.workshop.legalName,
          rfc: u.workshop.rfc,
          status: u.workshop.status,
        }
      : null,
  };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/ingresar");
  return user;
}

/** Para acciones que exigen un taller ya asociado (publicar, cotizar, firmar). */
export async function requireWorkshopUser(): Promise<CurrentUser & { workshopId: string }> {
  const user = await requireUser();
  if (!user.workshopId) redirect("/registro/taller");
  return user as CurrentUser & { workshopId: string };
}
