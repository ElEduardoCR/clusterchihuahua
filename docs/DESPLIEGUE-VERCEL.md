# Despliegue en Vercel

## Por qué fallaba

El proyecto nació con SQLite para desarrollo local. Eso **no puede funcionar en
Vercel**, por tres razones independientes:

1. **El archivo de la base no existe en el deploy.** `/prisma/*.db` está en
   `.gitignore`, así que nunca viajó al repositorio.
2. **El sistema de archivos de Vercel es de solo lectura.** Aunque el archivo
   estuviera ahí, cualquier escritura falla con `EROFS`.
3. **Cada invocación es efímera y aislada.** Dos peticiones pueden caer en
   instancias distintas; no hay estado compartido.

A eso se sumaban dos problemas más:

4. **`prisma generate` no corría en cada build.** Vercel cachea `node_modules`,
   así que el `postinstall` de Prisma no se vuelve a ejecutar y el cliente queda
   obsoleto. Es el origen del clásico
   `@prisma/client did not initialize yet. Please run "prisma generate"`.
5. **Los adjuntos se escribían a `./storage`**, otra escritura a disco imposible
   en Vercel.

Todo eso ya está corregido en el código. Falta la parte que requiere tus
credenciales: crear el proyecto de Supabase y configurar las variables.

---

## Paso 1 — Crear el proyecto en Supabase

1. <https://supabase.com/dashboard> → **New project**.
2. Elige región cercana (`us-west-1` o `us-east-1` para Chihuahua) y **anótala**:
   si algún día se aloja información sujeta a control de exportación, la región
   y quién administra la base son parte del análisis de cumplimiento
   (ver R-8 en [`LEGAL.md`](LEGAL.md)).
3. Guarda la contraseña de la base en un gestor. Supabase no la vuelve a mostrar.

## Paso 2 — Obtener las dos cadenas de conexión

**Project Settings → Database → Connection string.**

Necesitas dos, y son distintas a propósito:

| Variable | Pooler | Puerto | Quién la usa |
|---|---|---|---|
| `DATABASE_URL` | Transaction | `6543` | La aplicación en Vercel |
| `DIRECT_URL` | Session | `5432` | Solo `prisma migrate` |

```
DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres"
```

Tres detalles que rompen el deploy si se pasan por alto:

- **`?pgbouncer=true` es obligatorio** en `DATABASE_URL`. Sin él, Prisma intenta
  usar prepared statements y el pooler en modo transacción los rechaza. El
  síntoma es errores intermitentes tipo `prepared statement "s0" already exists`.
- **`connection_limit=1`** evita que cada función serverless acapare conexiones.
- **No uses la "Direct connection"** (`db.<ref>.supabase.co`): hoy solo responde
  por IPv6 y Vercel sale por IPv4. El pooler de sesión cumple la misma función.

## Paso 3 — Crear el bucket de archivos

**Storage → New bucket**, nombre `adjuntos`, **Private** (nunca público).

De **Project Settings → API** copia:

- `SUPABASE_URL` → *Project URL*
- `SUPABASE_SERVICE_ROLE_KEY` → *service_role*, la secreta

> La `service_role` key ignora RLS por completo. Solo se usa en
> `src/lib/storage.ts`, que es `server-only`, y jamás debe llevar el prefijo
> `NEXT_PUBLIC_`.

## Paso 4 — Aplicar las migraciones

Desde tu máquina, una sola vez:

```bash
DATABASE_URL="<tu DATABASE_URL>" DIRECT_URL="<tu DIRECT_URL>" npm run db:deploy
```

Y si quieres los datos de demostración (catálogos, talleres, licitaciones):

```bash
DATABASE_URL="<tu DATABASE_URL>" DIRECT_URL="<tu DIRECT_URL>" npm run db:seed
```

El seed es idempotente en los catálogos y no duplica solicitudes si ya existen.

**Las migraciones no corren solas en cada deploy, y es deliberado**: si
estuvieran en el build, cada *preview deployment* aplicaría cambios de esquema a
la base de producción. Se ejecutan a mano cuando toca.

## Paso 5 — Variables de entorno en Vercel

**Project → Settings → Environment Variables.** Márcalas para *Production*,
*Preview* y *Development*:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | Transaction pooler, puerto 6543, con `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | Session pooler, puerto 5432 |
| `AUTH_SECRET` | **Genera uno nuevo**: `openssl rand -base64 48` |
| `STORAGE_DRIVER` | `supabase` |
| `SUPABASE_URL` | `https://<ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | La key `service_role` |
| `SUPABASE_STORAGE_BUCKET` | `adjuntos` |
| `NEXT_PUBLIC_APP_URL` | La URL final del proyecto |

`AUTH_SECRET` debe ser **distinto** al de desarrollo. Si falta o mide menos de
32 caracteres, la aplicación falla al arrancar con un mensaje explícito.

## Paso 6 — Desplegar

Vercel detecta Next.js solo. No cambies el *Build Command*: el `package.json` ya
trae `prisma generate && next build`.

```bash
git push
```

---

## Si algo sigue fallando

Vercel muestra un ID numérico de build (como `1395555177`), que **no es un
código de error**: es el identificador del build. El texto real está en
**Deployments → el deploy fallido → Building / Functions**.

| Síntoma en el log | Causa | Solución |
|---|---|---|
| `@prisma/client did not initialize yet` | `prisma generate` no corrió | Ya resuelto: está en el `build` script |
| `Can't reach database server` | `DATABASE_URL` mal, o usaste la conexión directa IPv6 | Usa el pooler, puerto 6543 |
| `prepared statement "s0" already exists` | Falta `?pgbouncer=true` | Agrégalo a `DATABASE_URL` |
| `Error validating datasource: the URL must start with postgresql://` | Quedó una `DATABASE_URL` con `file:./dev.db` | Reemplázala en Vercel |
| `AUTH_SECRET no está configurado` | Variable faltante | Agrégala en Vercel |
| `EROFS: read-only file system` al subir un archivo | `STORAGE_DRIVER` no es `supabase` | Ponlo en `supabase` |
| `Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY` | Variables de Storage faltantes | Agrégalas |
| `The table public.X does not exist` | No corriste las migraciones | Paso 4 |
| Timeouts intermitentes bajo carga | Conexiones agotadas | Confirma `connection_limit=1` |

## Desarrollo local después de este cambio

**El `.env` local con `file:./dev.db` ya no sirve**: el esquema es PostgreSQL.

La opción más simple es apuntar el desarrollo al mismo Supabase (o, mejor, a un
segundo proyecto de Supabase solo para desarrollo, para no ensuciar producción):

```bash
# .env
DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres"
STORAGE_DRIVER="local"
AUTH_SECRET="<el que ya tenías, sirve para local>"
```

Con `STORAGE_DRIVER="local"` los archivos siguen yendo a `./storage` en tu
máquina, que es lo cómodo para desarrollar.

Si prefieres Postgres en tu propia máquina:

```bash
docker run -d --name cluster-pg -e POSTGRES_PASSWORD=local \
  -p 5432:5432 postgres:16
# DATABASE_URL="postgresql://postgres:local@localhost:5432/postgres"
# DIRECT_URL="postgresql://postgres:local@localhost:5432/postgres"
```
