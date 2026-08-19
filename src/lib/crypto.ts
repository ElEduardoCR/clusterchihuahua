import { createHash, randomBytes } from "node:crypto";

/** SHA-256 en hex. Se usa para sellar el texto de cada NDA y cada archivo. */
export function sha256(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/**
 * Sello de la cadena de evidencia de una firma: encadena el hash del documento
 * con los eventos del acto de firma. Si algo se altera despues, no reproduce.
 */
export function evidenceSeal(parts: {
  documentHash: string;
  acceptedAt: Date;
  signerEmail: string;
  workshopId: string;
  events: { type: string; createdAt: Date }[];
}): string {
  const chain = [
    parts.documentHash,
    parts.acceptedAt.toISOString(),
    parts.signerEmail.toLowerCase(),
    parts.workshopId,
    ...parts.events.map((e) => `${e.type}@${e.createdAt.toISOString()}`),
  ].join("|");
  return sha256(chain);
}
