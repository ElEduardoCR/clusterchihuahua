import "server-only";
import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { sha256, randomToken } from "@/lib/crypto";

/**
 * Capa de almacenamiento con una sola interfaz para que la aplicacion no sepa
 * si los archivos viven en disco (desarrollo) o en Supabase Storage (produccion).
 *
 * Regla que no se negocia en ninguno de los dos drivers: los archivos NUNCA se
 * sirven directamente. Se entregan por `/api/archivos/[id]`, que verifica el NDA
 * y registra el acceso. En Supabase esto significa bucket PRIVADO y URL firmada
 * de vida corta que se consume en el servidor — nunca se manda al navegador,
 * porque una URL firmada que llega al cliente se puede reenviar por WhatsApp y
 * ahi se pierde toda la trazabilidad que sostiene el caso legal.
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

function objectKey(originalName: string, folder: string): string {
  const ext = path.extname(originalName).slice(0, 12);
  return `${folder}/${Date.now()}-${randomToken(8)}${ext}`;
}

/* --------------------------------------------------------------- disco local */

// Ruta fija dentro del proyecto: mantenerla estatica evita que el bundler
// tenga que rastrear todo el arbol de archivos en el build.
const localRoot = path.join(process.cwd(), "storage");

const localDriver: StorageDriver = {
  async put(buffer, originalName, folder) {
    const key = objectKey(originalName, folder);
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

/* ----------------------------------------------------------- Supabase Storage */

export const SUPABASE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET ?? "adjuntos";

let cachedClient: SupabaseClient | null = null;

function supabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY. " +
        "Configúralas en Vercel (Settings → Environment Variables) o cambia STORAGE_DRIVER a \"local\".",
    );
  }

  // La service role key ignora RLS. Solo puede usarse aquí, en servidor: este
  // módulo es "server-only" y la clave nunca lleva prefijo NEXT_PUBLIC_.
  cachedClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedClient;
}

const supabaseDriver: StorageDriver = {
  async put(buffer, originalName, folder) {
    const key = objectKey(originalName, folder);
    const { error } = await supabaseAdmin()
      .storage.from(SUPABASE_BUCKET)
      .upload(key, buffer, { contentType: "application/octet-stream", upsert: false });

    if (error) throw new Error(`No se pudo guardar el archivo: ${error.message}`);
    return { storagePath: key, sha256: sha256(buffer), sizeBytes: buffer.byteLength };
  },

  async get(storagePath) {
    const { data, error } = await supabaseAdmin()
      .storage.from(SUPABASE_BUCKET)
      .download(storagePath);

    if (error || !data) throw new Error(`Archivo no disponible: ${error?.message ?? "sin datos"}`);
    return Buffer.from(await data.arrayBuffer());
  },

  async remove(storagePath) {
    await supabaseAdmin().storage.from(SUPABASE_BUCKET).remove([storagePath]);
  },
};

export function storage(): StorageDriver {
  return process.env.STORAGE_DRIVER === "supabase" ? supabaseDriver : localDriver;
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
