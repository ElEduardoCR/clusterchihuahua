# Migración de SQLite local a Supabase

El esquema se escribió desde el inicio pensando en este paso. No hay nada que
rediseñar; es un cambio de provider más tres integraciones opcionales.

## Por qué migra limpio

| Decisión tomada en el diseño | Por qué importa al migrar |
|---|---|
| Sin enums nativos de Prisma (SQLite no los soporta) | Los campos son `String` validados en `src/lib/enums.ts` + Zod. En Postgres pueden quedarse como `text` o convertirse a enums nativos sin tocar la aplicación. |
| Sin arrays escalares | Capacidades, certificaciones y materiales son tablas de relación: portables y además filtrables por índice. |
| Sin `Decimal` | El dinero es `Int` de centavos MXN. Nada de redondeos al cambiar de motor. |
| Ids `cuid()` generados en la aplicación | No dependen de secuencias del motor. |
| Almacenamiento tras una interfaz | `src/lib/storage.ts` expone `put/get/remove`. Cambiar a Supabase Storage no toca ninguna página. |
| Auth propia, sesión en tabla | Migrar a Supabase Auth es opcional, no forzoso. |

## Paso 1 — Base de datos

1. Crear el proyecto en Supabase. **Fijar y documentar la región** (ver R-8 en `LEGAL.md`).

2. En `prisma/schema.prisma`, cambiar el datasource:

   ```prisma
   datasource db {
     provider  = "postgresql"
     url       = env("DATABASE_URL")       // pooler, puerto 6543
     directUrl = env("DIRECT_URL")         // conexión directa, puerto 5432
   }
   ```

   `directUrl` es necesario porque las migraciones no funcionan a través del pooler.

3. En `.env`:

   ```
   DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true"
   DIRECT_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres"
   ```

4. Regenerar el historial de migraciones desde cero (el de SQLite no sirve en Postgres):

   ```bash
   rm -rf prisma/migrations
   npx prisma migrate dev --name init_postgres
   npm run db:seed
   ```

   Si ya hay datos reales en SQLite, exportarlos antes con un script de lectura
   por modelo e insertarlos con el cliente de Prisma ya apuntando a Postgres.
   Respetar el orden: catálogos → talleres → usuarios → NDA templates → RFQ → resto.

## Paso 2 — Almacenamiento de archivos

Implementar el driver de Supabase en `src/lib/storage.ts` (el `case "supabase"`
ya está reservado y hoy lanza un error explícito).

Reglas que no se negocian:

- **Bucket privado.** Nunca público, ni "público con URL difícil de adivinar".
- **No exponer URLs firmadas directamente en la página.** El archivo se sigue
  sirviendo por `/api/archivos/[id]`, que verifica el NDA y registra el acceso.
  Si el enlace firmado llega al navegador, se puede reenviar por WhatsApp y se
  pierde justamente la trazabilidad que sostiene el caso legal.
- Vida corta de la URL firmada (segundos), generada del lado del servidor y
  consumida ahí mismo.

```ts
// Bosquejo del driver
const supabaseDriver: StorageDriver = {
  async put(buffer, originalName, folder) { /* .storage.from(BUCKET).upload(...) */ },
  async get(storagePath)                  { /* .createSignedUrl(path, 30) + fetch */ },
  async remove(storagePath)               { /* .storage.from(BUCKET).remove([path]) */ },
};
```

## Paso 3 — Row Level Security (opcional pero recomendado)

Prisma se conecta con el rol `postgres` y **no pasa por RLS**. La autorización
vive hoy en `src/lib/access.ts` y `src/lib/nda.ts`, que es donde debe estar
mientras el único cliente sea el servidor de Next.

RLS se vuelve necesaria el día que algo consulte la base sin pasar por la
aplicación: el cliente JS de Supabase desde el navegador, una app móvil, o un
proceso de terceros. En ese caso, las políticas mínimas serían:

- `workshops`: lectura solo de talleres `VERIFIED`.
- `rfqs`: lectura si `visibility = 'PUBLIC'`, o si el taller del usuario es el
  comprador, o si existe una invitación.
- `attachments`: lectura **solo** si existe una fila en `nda_acceptances` para
  ese `(rfq_id, workshop_id)` sin `revoked_at` y no vencida. Es la traducción
  literal a SQL de `ndaGate()`.
- `nda_acceptances`, `asset_access_logs`, `audit_logs`: `INSERT` permitido,
  `UPDATE`/`DELETE` prohibidos para todos los roles de aplicación. Son bitácoras;
  si se pueden editar, dejan de ser prueba.

Recomendación fuerte: aunque no se active RLS, aplicar ya en Postgres los
`REVOKE UPDATE, DELETE` sobre las tres tablas de bitácora.

## Paso 4 — Auth (opcional)

Solo tiene sentido si se quiere OAuth, magic links o recuperación de contraseña
gestionada. La auth actual (bcrypt + JWT en cookie httpOnly + sesión revocable
en tabla) es funcional y no bloquea nada.

Si se migra: `users.id` pasa a ser el `auth.users.id` de Supabase, el campo
`passwordHash` desaparece, y `getCurrentUser()` en `src/lib/auth.ts` se
reescribe contra el cliente de Supabase. Todo lo demás —incluida la lógica de
NDA— queda igual, porque depende de `workshopId`, no del mecanismo de login.

## Lista de verificación

- [ ] Región del proyecto elegida y documentada
- [ ] `provider` y `directUrl` actualizados
- [ ] Migraciones regeneradas y seed corriendo contra Postgres
- [ ] Bucket privado creado; driver implementado
- [ ] Descargas siguen pasando por `/api/archivos/[id]`
- [ ] `REVOKE UPDATE, DELETE` en `nda_acceptances`, `asset_access_logs`, `audit_logs`
- [ ] `AUTH_SECRET` rotado y distinto del de desarrollo
- [ ] Respaldos automáticos activados y probados con una restauración real
