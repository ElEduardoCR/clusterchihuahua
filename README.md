# Clúster de Manufactura de Chihuahua

Plataforma B2B que conecta talleres de manufactura de Chihuahua entre sí —maquinado
CNC, soldadura, automatización, lámina, acabados y metrología— para pedirse
cotizaciones, mandarse trabajo y participar en licitaciones abiertas al clúster.

Taller con taller, no corporativo con proveedor.

La pieza que la diferencia: **cuando un proyecto lleva información confidencial,
nadie ve un plano hasta firmar el NDA, y cada acceso queda registrado.**

## Cómo correrlo

Necesitas una base PostgreSQL. Lo más rápido es un proyecto de Supabase (gratis);
también sirve Postgres local con Docker. Los detalles están en
[`docs/DESPLIEGUE-VERCEL.md`](docs/DESPLIEGUE-VERCEL.md#desarrollo-local-después-de-este-cambio).

```bash
npm install
cp .env.example .env      # pega DATABASE_URL y DIRECT_URL
npm run db:deploy         # aplica las migraciones
npm run db:seed           # datos de demostración
npm run dev
```

Abre <http://localhost:3000>.

### Cuentas de demostración

Contraseña para todas: `Cluster2026!`

| Correo | Taller | Para ver |
|---|---|---|
| `akterrazas@sierraautomation.mx` | Sierra Automation | Publicó la licitación ITAR; ve quién firmó su NDA y la bitácora de accesos |
| `lchavez@acabadosdelnorte.mx` | Acabados del Norte | Invitación con NDA pendiente: el flujo de firma desde cero |
| `rocio@precisiondelicias.mx` | Precisión Delicias | Ya firmó un NDA; ve la constancia con su huella SHA-256 |
| `gerardo@sijsoldadura.mx` | SIJ Soldadura | Licitación abierta sin NDA |
| `admin@clusterchihuahua.mx` | — | Administración del clúster |

## Qué hace

**Directorio de talleres.** Búsqueda por proceso, ciudad y certificación, no por
nombre de empresa: así se encuentra quién puede hacer la pieza. Catálogo de 39
procesos, 9 certificaciones y 12 materiales.

**Solicitudes directas.** Un taller pide cotización a talleres puntuales. Privada:
solo la ven los invitados.

**Licitaciones.** Un taller publica un proyecto al clúster completo (o a una lista
de invitados). Con fecha de cierre, ventana de preguntas, criterios de evaluación
publicados por adelantado, comparativa de propuestas y adjudicación.

**Preguntas y respuestas públicas.** En licitaciones, la respuesta se publica a
todos los participantes. Ningún taller recibe información que los demás no tienen.

**Confidencialidad.** Es el núcleo, y está descrito abajo.

## Cómo funciona el NDA

Cuando quien publica marca el proyecto como confidencial:

1. **El aviso de NDA es público.** Título, resumen, proceso, plazo, vigencia de la
   obligación y régimen de control de exportación se ven sin firmar nada. Un taller
   no debería descubrir que hay un NDA después de invertir dos horas.

2. **El material técnico no se entrega.** Detalle técnico, partidas marcadas y
   archivos quedan bloqueados. El bloqueo se aplica en la interfaz **y** en la ruta
   de descarga: no hay forma de saltárselo con la URL.

3. **Se muestra el texto íntegro antes de aceptar**, ya personalizado con la razón
   social y el RFC de ambas empresas. El botón de firma no se habilita hasta
   recorrer el documento completo.

4. **Se firma declarando identidad y facultades.** Nombre, cargo, razón social y
   RFC, con casillas separadas para la declaración de facultades y para la
   aceptación del convenio.

5. **Se conserva la evidencia.** El texto exacto que se aceptó (no la plantilla),
   su huella SHA-256, la fecha, la IP, el navegador y la bitácora paso a paso del
   acto de firma, todo sellado en cadena.

6. **Cada descarga queda registrada** —y los intentos bloqueados también.

Quien publica ve en todo momento quién firmó, con qué huella y quién abrió qué.

**Por qué este diseño.** En México la información técnica se protege como secreto
industrial (arts. 163-172 LFPPI), y esa protección depende de acreditar que se
adoptaron medidas razonables de confidencialidad. Cada registro anterior existe
para poder acreditarlo. El análisis completo, con los artículos aplicables y las
recomendaciones para no meterse en problemas, está en **[`docs/LEGAL.md`](docs/LEGAL.md)**.

## Control de exportación

Buena parte de la manufactura de Chihuahua es proveedora de cadenas aeroespaciales
y de defensa de Estados Unidos. Quien publica debe declarar si la información está
sujeta a ITAR o EAR; la declaración activa el NDA de forma forzosa y advierte a
cada taller antes de firmar que esas reglas siguen a la información aunque el
taller esté en México.

Hay una recomendación pendiente e importante al respecto (R-6 en `docs/LEGAL.md`).

## Stack

- **Next.js 16** (App Router, Server Actions) · **React 19** · **TypeScript**
- **Tailwind CSS v4**
- **Prisma 6** sobre **PostgreSQL** (Supabase), con archivos en Supabase Storage
  (bucket privado). Despliegue en **Vercel** —
  ver [`docs/DESPLIEGUE-VERCEL.md`](docs/DESPLIEGUE-VERCEL.md)
- Autenticación propia: bcrypt + JWT en cookie httpOnly + sesión revocable en base
- Zod para validación

## Estructura

```
prisma/
  schema.prisma              Esquema completo y comentado (PostgreSQL)
  migrations/                Init + bitácoras inmutables por trigger
  seed.ts                    Catálogos + 8 talleres + licitaciones de ejemplo
  templates/
    nda-estandar-v1.md       Convenio de confidencialidad del clúster
src/
  lib/
    nda.ts                   Núcleo: render, firma, evidencia, bitácora
    access.ts                Niveles de acceso NONE / TEASER / CONFIDENTIAL
    auth.ts, session.ts      Sesión y control de identidad
    storage.ts               Almacenamiento: disco en local, Supabase en producción
    crypto.ts                SHA-256 y sello de cadena de evidencia
  app/
    (app)/                   Aplicación autenticada
      licitaciones/          Tablero, detalle y publicación
      solicitudes/           Cotizaciones directas
      nda/[folio]/           Lectura, firma y constancia
      talleres/              Directorio y perfiles
    api/archivos/[id]/       Descarga con verificación de NDA
    legal/[documento]/       Términos, privacidad, confidencialidad
content/legal/               Textos legales en Markdown, editables sin tocar código
docs/
  LEGAL.md                   Análisis jurídico y recomendaciones
  DESPLIEGUE-VERCEL.md       Despliegue paso a paso y diagnóstico de errores
  MIGRACION-SUPABASE.md      Decisiones sobre RLS, Auth y respaldos
  PENDIENTES.md              Qué falta antes de producción
```

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm run typecheck` | Verificación de tipos |
| `npm run db:deploy` | Aplica migraciones pendientes |
| `npm run db:seed` | Siembra datos de ejemplo |
| `npm run db:studio` | Explorador visual de la base |
| `npm run db:reset` | Borra, migra y vuelve a sembrar |

## Despliegue

Está en Vercel + Supabase. Los pasos, las variables de entorno exactas y una
tabla de diagnóstico de errores comunes están en
[`docs/DESPLIEGUE-VERCEL.md`](docs/DESPLIEGUE-VERCEL.md).

## Antes de operar con talleres reales

Ver [`docs/PENDIENTES.md`](docs/PENDIENTES.md). Lo más importante: rotar
`AUTH_SECRET`, verificación de correo, correo transaccional, panel de verificación
de talleres, y las recomendaciones legales R-1, R-2 y R-6 de `docs/LEGAL.md`.

Los textos legales publicados son borradores fundamentados y deben ser revisados
por un abogado antes de producción.
