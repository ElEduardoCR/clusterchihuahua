# Pendientes antes de producción

Estado honesto del proyecto: la funcionalidad del clúster está completa y probada
de punta a punta. Lo que sigue es lo que falta para operar con talleres reales.

## Ya resuelto en el despliegue

- [x] Migración a PostgreSQL/Supabase (`docs/DESPLIEGUE-VERCEL.md`)
- [x] `prisma generate` en el build (fallaba en Vercel por caché de `node_modules`)
- [x] Almacenamiento de archivos en Supabase Storage con bucket privado
- [x] Bitácoras inmutables por trigger en Postgres

## Seguridad — bloqueantes

- [ ] **Rotar `AUTH_SECRET`.** El de `.env` es de desarrollo. En Vercel debe ser
      uno distinto, generado con `openssl rand -base64 48`.
- [ ] **Verificación de correo** en el alta. Hoy la cuenta queda activa de inmediato.
- [ ] **Límite de intentos de inicio de sesión** por IP y por cuenta.
- [ ] **HTTPS forzado** y cookie `secure` (ya condicionada a `NODE_ENV=production`).
- [ ] **Cifrado en reposo** de los archivos subidos.
- [ ] **Antivirus / validación profunda** de archivos. Hoy se filtra por MIME y
      tamaño; `application/octet-stream` está permitido porque los formatos CAD
      (STEP, IGES, DXF) llegan así, y eso es una puerta ancha.
- [ ] **Cabeceras de seguridad** (CSP, HSTS, Referrer-Policy) en `next.config.ts`.

## Confidencialidad — funcionalidad prometida no implementada

- [ ] **Marca de agua dinámica** al descargar (`Attachment.watermarkOnDownload`
      existe en el esquema, la implementación no). Estampar taller, folio y fecha
      en los PDF y planos hace rastreable una filtración.
- [ ] **Revocación de NDA** desde la interfaz. El campo `revokedAt` existe y
      `ndaGate()` ya lo respeta; falta la acción y la pantalla.
- [ ] **Aviso de vencimiento** de NDA próximo a expirar.
- [ ] **Constancia NOM-151** de un prestador acreditado (R-1 en `LEGAL.md`).
- [ ] **Firma con e.firma del SAT** para proyectos de alto valor
      (`NdaAcceptance.method = EFIRMA_SAT` está previsto).
- [ ] **Bloquear adjuntos en proyectos ITAR** (R-6 en `LEGAL.md`). Cambio pequeño,
      reduce mucho riesgo.

## Funcionalidad

- [ ] **Correo transaccional.** Las notificaciones viven solo dentro de la
      aplicación; nadie se entera de una invitación si no entra.
- [ ] **Panel de administración del clúster** para verificar talleres. Hoy se hace
      cambiando `status` en la base (`npm run db:studio`).
- [ ] **Edición del perfil del taller** y alta de equipo. El alta funciona; editar
      después, no.
- [ ] **Invitar compañeros de trabajo** al taller.
- [ ] **Cotización por partida** (`QuoteItem` existe en el esquema; la UI captura
      solo el total).
- [ ] **Mensajería directa** por cotización (`Message` existe; no hay pantalla).
- [ ] **Borradores** de solicitud. Hoy se publica de inmediato.
- [ ] **Cierre automático** de licitaciones vencidas (hoy `closesAt` se respeta al
      cotizar, pero el estado no cambia solo).

## Mantenimiento

- [ ] **Migrar la configuración de seed a `prisma.config.ts`.** La clave
      `package.json#prisma` está deprecada y desaparece en Prisma 7. Hoy solo
      emite un aviso en el build.

## Calidad

- [ ] Pruebas automatizadas. Prioridad, en este orden: `ndaGate()`,
      `resolveRfqAccess()`, la ruta `/api/archivos/[id]` y `signNda()`. Son las
      cuatro piezas donde un error significa filtrar información confidencial.
- [ ] Paginación en directorio y tableros (hoy tope de 60 resultados).
- [ ] Índices adicionales cuando haya volumen real.
- [ ] Accesibilidad: revisión de foco y lectores de pantalla en el flujo de firma.
