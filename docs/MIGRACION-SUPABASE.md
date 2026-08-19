# Supabase: qué ya está hecho y qué queda opcional

La migración de SQLite a PostgreSQL **ya se aplicó al código**. Los pasos
operativos (crear el proyecto, obtener las cadenas, correr migraciones,
configurar Vercel) están en [`DESPLIEGUE-VERCEL.md`](DESPLIEGUE-VERCEL.md).

Este documento cubre lo que queda como decisión de arquitectura.

## Lo que ya se hizo

| Cambio | Dónde |
|---|---|
| `provider` a `postgresql` + `directUrl` para migraciones | `prisma/schema.prisma` |
| Migraciones regeneradas para Postgres (25 tablas, 43 índices, 46 FK) | `prisma/migrations/20260819200000_init/` |
| Bitácoras vueltas inmutables por trigger | `prisma/migrations/20260819200100_bitacoras_append_only/` |
| Driver de Supabase Storage con bucket privado | `src/lib/storage.ts` |
| `prisma generate` incorporado al build | `package.json` |

El esquema migró sin rediseño porque se escribió para esto desde el principio:
sin enums nativos, sin arrays escalares, dinero en centavos enteros e ids
`cuid()` generados por la aplicación.

## Row Level Security — cuándo hace falta

Prisma se conecta con un rol privilegiado y **no pasa por RLS**. La autorización
vive hoy en `src/lib/access.ts` y `src/lib/nda.ts`, que es donde debe estar
mientras el único cliente sea el servidor de Next.

RLS se vuelve necesaria el día que algo consulte la base sin pasar por la
aplicación: el cliente JS de Supabase desde el navegador, una app móvil o un
proceso de terceros. En ese caso, las políticas mínimas:

- `workshops`: lectura solo de talleres `VERIFIED`.
- `rfqs`: lectura si `visibility = 'PUBLIC'`, o si el taller del usuario es el
  comprador, o si existe una invitación.
- `attachments`: lectura **solo** si existe fila en `nda_acceptances` para ese
  `(rfq_id, workshop_id)` sin `revoked_at` y no vencida. Es la traducción
  literal a SQL de `ndaGate()`.
- Bitácoras: `INSERT` permitido, `UPDATE`/`DELETE` prohibidos. Esto último ya
  está resuelto con los triggers, que aplican incluso al rol privilegiado.

## Supabase Auth — opcional

Solo tiene sentido si se quiere OAuth, magic links o recuperación de contraseña
gestionada. La autenticación actual (bcrypt + JWT en cookie httpOnly + sesión
revocable en tabla) es funcional y no bloquea nada.

Si se migra: `users.id` pasa a ser el `auth.users.id` de Supabase, desaparece
`passwordHash`, y `getCurrentUser()` en `src/lib/auth.ts` se reescribe contra el
cliente de Supabase. Todo lo demás —incluida la lógica de NDA— queda igual,
porque depende de `workshopId`, no del mecanismo de login.

## Storage: la regla que no se negocia

El bucket es **privado** y los archivos se siguen sirviendo por
`/api/archivos/[id]`, que verifica el NDA y registra el acceso.

No se deben exponer URLs firmadas en la página. Una URL firmada que llega al
navegador se puede reenviar por WhatsApp, y ahí se pierde exactamente la
trazabilidad que sostiene el caso legal del art. 163 LFPPI. El driver descarga
el objeto en el servidor y lo entrega por la ruta autenticada.

## Respaldos

Supabase hace respaldos automáticos según el plan. Conviene:

- Verificar la retención que da tu plan.
- **Probar una restauración real** antes de operar con talleres reales.
- Considerar exportación periódica de `nda_acceptances` y las bitácoras a un
  almacenamiento separado: son la evidencia, y no conviene que dependan de un
  solo proveedor.
