import "server-only";
import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { sha256, randomToken } from "@/lib/crypto";

/**
 * Capa de almacenamiento con una sola interfaz para poder cambiar disco local
 * por Supabase Storage sin tocar las rutas ni los componentes.
 * Los archivos NUNCA se sirven de forma estatica: se entregan por
 * `/api/archivos/[id]`, que valida el NDA antes de responder.
 */
export type StoredFile = {
  storagePath: string;
  sha256: string;
  sizeBytes: number;
};

export interface StorageDriver {
  put(buffer: Buffer, originalName: string, folder: string): Promise<StoredFile>;
  get(storagePath: string): Promise<Buffer>;
  remove(storagePath: string): Promise<void>;
}

// Ruta fija dentro del proyecto: mantenerla estatica evita que el bundler
// tenga que rastrear todo el arbol de archivos en el build.
const localRoot = path.join(process.cwd(), "storage");

const localDriver: StorageDriver = {
  async put(buffer, originalName, folder) {
    const ext = path.extname(originalName).slice(0, 12);
    const key = `${folder}/${Date.now()}-${randomToken(8)}${ext}`;
    const target = path.join(localRoot, key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, buffer);
    return { storagePath: key, sha256: sha256(buffer), sizeBytes: buffer.byteLength };
  },
  async get(storagePath) {
    // Bloquea path traversal: la ruta resuelta debe seguir dentro de localRoot.
    const target = path.resolve(localRoot, storagePath);
    if (!target.startsWith(localRoot + path.sep)) {
      throw new Error("Ruta de archivo inválida");
    }
    return readFile(target);
  },
  async remove(storagePath) {
    const target = path.resolve(localRoot, storagePath);
    if (!target.startsWith(localRoot + path.sep)) return;
    await unlink(target).catch(() => undefined);
  },
};

export function storage(): StorageDriver {
  switch (process.env.STORAGE_DRIVER) {
    case "supabase":
      // Pendiente: implementar con @supabase/storage-js usando un bucket
      // PRIVADO y URLs firmadas de corta vida. Ver docs/MIGRACION-SUPABASE.md
      throw new Error("El driver de Supabase Storage aún no está implementado.");
    default:
      return localDriver;
  }
}

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/zip",
  "application/x-zip-compressed",
  "application/octet-stream", // STEP, IGES, DXF y demás formatos CAD
  "text/plain",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
]);
