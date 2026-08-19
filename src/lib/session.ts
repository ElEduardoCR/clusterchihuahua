import { SignJWT, jwtVerify, type JWTPayload } from "jose";

/**
 * El JWT solo transporta identidad; la revocacion real se valida contra la
 * tabla `sessions` en cada request de servidor. El middleware corre en runtime
 * edge (sin Prisma), por eso ahi solo se verifica la firma del token.
 */
export const SESSION_COOKIE = "cmc_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 dias

export type SessionClaims = {
  sub: string; // userId
  sid: string; // sessionId
  wid: string | null; // workshopId
  rol: string;
  adm: boolean;
};

function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET no está configurado o es demasiado corto. Genera uno con: openssl rand -base64 48",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(claims: SessionClaims): Promise<string> {
  return new SignJWT(claims as unknown as JWTPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("cluster-manufactura-chihuahua")
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

export async function verifySessionToken(token: string): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      issuer: "cluster-manufactura-chihuahua",
    });
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") return null;
    return {
      sub: payload.sub,
      sid: payload.sid as string,
      wid: (payload.wid as string | null) ?? null,
      rol: (payload.rol as string) ?? "MEMBER",
      adm: Boolean(payload.adm),
    };
  } catch {
    return null;
  }
}
