# Base legal del módulo de NDA y qué hacer para no meternos en problemas

> **Aviso.** Esto es investigación aplicada al diseño del producto, no asesoría jurídica.
> Antes de producción, un abogado mexicano con práctica en propiedad industrial y
> contratos mercantiles debe validar la plantilla de NDA, los términos de uso y el
> aviso de privacidad. Lo que sigue es el mapa para que esa revisión sea corta y barata,
> no para sustituirla.

---

## 1. Resumen ejecutivo

Tres preguntas y sus respuestas cortas:

| Pregunta | Respuesta |
|---|---|
| ¿Un NDA aceptado con un clic es válido en México? | **Sí.** El Código de Comercio equipara el mensaje de datos al documento escrito y la aceptación electrónica al consentimiento expreso. |
| ¿Es *suficiente*? | **Depende de la evidencia.** La firma electrónica simple es válida, pero si el firmante la desconoce, quien la invoca carga con probar la atribución. Por eso el sistema guarda evidencia redundante. |
| ¿Dónde está el riesgo real de la plataforma? | **No en la validez del NDA**, sino en tres frentes: (a) que la plataforma sea vista como parte o custodio del secreto ajeno, (b) el control de exportación estadounidense (ITAR/EAR), (c) protección de datos personales bajo la ley de 2025. |

El riesgo mayor y menos obvio es el **(b)**: un plano ITAR alojado en un servidor accesible por personas no autorizadas puede ser una infracción de EE. UU. aunque todo ocurra en Chihuahua.

---

## 2. Qué se está protegiendo: el secreto industrial

La información que un taller entrega para cotizar —planos, tolerancias, hojas de proceso, programas CNC, identidad del cliente final— se protege en México como **secreto industrial**, regulado en los **artículos 163 a 172 de la Ley Federal de Protección a la Propiedad Industrial** (LFPPI, DOF 1 de julio de 2020).

El artículo 163 define el secreto industrial como la información de aplicación industrial o comercial que su titular guarde con carácter confidencial, que le signifique obtener o mantener una ventaja competitiva, y **respecto de la cual haya adoptado los medios o sistemas suficientes para preservar su confidencialidad y el acceso restringido a la misma**.

Esa última condición es todo el diseño del producto. A diferencia de una marca o una patente, **el secreto industrial no se registra ante el IMPI**: en juicio no se exhibe un título, se acreditan las medidas. Un taller que mandó los planos por WhatsApp sin convenio tiene muy poco que reclamar.

La LFPPI contempla consecuencias civiles, administrativas y penales por la apropiación o divulgación indebida. En materia penal se suma el **artículo 211 bis del Código Penal Federal**.

**Traducción a producto:** cada registro que el sistema genera —el convenio firmado, su huella, la bitácora del acto de firma, el log de descargas, el bloqueo del acceso sin NDA— existe para que el taller pueda acreditar el requisito del 163. No son adornos de UI.

---

## 3. Validez del NDA aceptado electrónicamente

### 3.1 Los artículos que sostienen el clickwrap

| Norma | Qué establece | Para qué sirve aquí |
|---|---|---|
| **CCom art. 89 bis** | No se niegan efectos jurídicos, validez ni fuerza obligatoria a la información por estar contenida en un mensaje de datos. | El NDA electrónico no es un contrato de segunda. |
| **CCom art. 90** | El mensaje de datos se presume del emisor si se envió usando los medios de identificación asignados —claves o contraseñas—. | Base de la **atribución**: la aceptación se imputa a la cuenta del taller. |
| **CCom art. 93** | Cuando la ley exija forma escrita, el mensaje de datos la satisface si la información es accesible para ulterior consulta. | Por eso se conserva el texto renderizado, consultable. |
| **CCom art. 97 y ss.** | Requisitos de la firma electrónica avanzada y de los prestadores de servicios de certificación. | La ruta para elevar el estándar probatorio (ver 3.3). |
| **CCom art. 1298-A** | Reconoce a los mensajes de datos como prueba. | Admisibilidad en juicio. |
| **CCF arts. 1803 y 1834 bis** | El consentimiento por medios electrónicos es consentimiento expreso; el requisito de firma se satisface por medios electrónicos atribuibles a las partes. | Cierra el argumento en materia civil. |
| **NOM-151-SCFI-2016** | Requisitos para la conservación de mensajes de datos y digitalización de documentos. | Es la norma que define cómo conservar íntegro lo firmado. |

Rige el **principio de neutralidad tecnológica**: la validez no depende de una plataforma ni de un formato, sino de poder demostrar quién intervino y en qué condiciones manifestó su voluntad.

### 3.2 Dónde se pierden estos casos

No se pierden porque el juez diga "eso fue un clic". Se pierden por:

1. **No poder probar qué texto se aceptó.** Si la plantilla se editó después, no hay forma de saber qué firmó el taller. → *Mitigación:* se guarda el **texto renderizado**, no la plantilla, con su SHA-256. Las plantillas son inmutables: editar = nueva versión.
2. **No poder probar que hubo oportunidad de leer.** Un checkbox al pie de un enlace es débil. → *Mitigación:* el texto íntegro se despliega en pantalla y el botón de firma **no se habilita hasta recorrerlo completo**; se registra el evento `SCROLLED_TO_END`.
3. **Negar las facultades del firmante.** "Quien hizo clic era un capturista, no podía obligar a la empresa." → *Mitigación:* casilla separada de declaración de facultades, con nombre, cargo y RFC de la persona moral, todo capturado en el momento. Ver la recomendación R-4.
4. **No poder probar la fecha.** → *Mitigación parcial:* sello propio encadenado. La solución completa es la constancia NOM-151 de un tercero (R-1).

### 3.3 Firma simple vs. avanzada

La firma electrónica **simple** (usuario + contraseña + registro de la aceptación) es válida. La **avanzada** —e.firma del SAT o certificado de un PSC autorizado— agrega presunción de atribución al titular del certificado.

Diferencia práctica: con firma simple, si el taller niega haber firmado, **quien invoca el convenio debe demostrar la atribución** con los registros del sistema. Con firma avanzada, la carga se invierte.

**Recomendación de diseño:** clickwrap reforzado como estándar (fricción baja, que es lo que permite que el clúster se use), con e.firma disponible como opción para proyectos de alto valor. El esquema de datos ya contempla `method = EFIRMA_SAT`; falta la integración.

---

## 4. Cómo se mapea la ley al producto

| Requisito jurídico | Implementación | Dónde vive |
|---|---|---|
| Medidas razonables de confidencialidad (LFPPI 163) | Acceso denegado sin NDA vigente, en UI **y** en la ruta de descarga | `src/lib/access.ts`, `src/app/api/archivos/[id]/route.ts` |
| Consentimiento expreso (CCF 1803) | Dos casillas separadas: facultades y aceptación | `src/app/(app)/nda/[folio]/sign-form.tsx` |
| Oportunidad real de conocer el texto | Botón bloqueado hasta recorrer el documento; evento registrado | mismo archivo + `NdaAcceptanceEvent` |
| Integridad de lo firmado (CCom 93, NOM-151) | Texto renderizado + SHA-256 + sello encadenado | `src/lib/nda.ts`, `src/lib/crypto.ts` |
| Atribución (CCom 90) | Sesión autenticada, IP, agente de usuario, correo, taller | `NdaAcceptance` |
| Acreditación de control de acceso | Bitácora de cada consulta y descarga, **incluidos los intentos bloqueados** | `AssetAccessLog` |
| Trazabilidad general | Bitácora append-only de acciones relevantes | `AuditLog` |
| Transparencia hacia el participante | El NDA, su vigencia y el régimen de exportación son públicos desde el aviso | `src/components/nda-gate-panel.tsx` |

Un detalle deliberado: **la administración de la plataforma no obtiene acceso automático al material confidencial.** Ve metadatos y bitácoras, no planos. Es una decisión de diseño con consecuencia jurídica directa —ver sección 6.

---

## 5. Control de exportación (ITAR / EAR) — el riesgo grande

Chihuahua es proveedor de cadenas aeroespaciales y de defensa estadounidenses. Esto trae dos regímenes de EE. UU.:

- **ITAR** (22 C.F.R. §§ 120-130), para artículos y datos técnicos de defensa listados en la USML.
- **EAR** (15 C.F.R. §§ 730-774), para bienes y tecnología de uso dual de la CCL.

Tres hechos que cambian el diseño:

1. **Los controles siguen a la información, no a la geografía.** Un plano ITAR sigue siendo *technical data* controlado aunque el taller, el servidor y las personas estén en México.
2. **Poner el archivo a disposición ya es la conducta relevante.** Un CAD en una carpeta compartida se regula igual que un plano impreso en una bóveda. No hace falta que alguien lo descargue.
3. **La responsabilidad se propaga en la cadena.** Si un taller no autorizado fabrica una pieza ITAR, quien le pasó los datos puede compartir la infracción aunque no lo supiera.

**Un NDA mexicano no sustituye el cumplimiento de ITAR/EAR.** Son cosas distintas: el NDA es un contrato entre privados; el control de exportación es derecho público extranjero con sanciones penales.

### Lo que ya hace el producto

- Campo obligatorio de régimen (`NONE` / `EAR` / `ITAR` / `UNKNOWN`) al publicar.
- Declarar régimen distinto de `NONE` **activa el NDA de forma forzosa** y no permite desactivarlo.
- Advertencia explícita al taller antes de firmar, con la aclaración de que las reglas siguen a la información.
- Cláusula séptima del convenio, redactada según el régimen declarado.
- Marcado de adjuntos como `isExportControlled`.
- Campo `itarRegistered` y `exportControlAware` en el perfil del taller.

### Lo que falta y es serio

Ver recomendaciones **R-6 a R-8**. En particular: mientras la plataforma no tenga un control de residencia de datos y de acceso por persona, **la postura defendible es no alojar archivos ITAR en la plataforma**. La plataforma sirve para descubrir, acordar el NDA y coordinar; el intercambio del CAD controlado se hace por el canal que el titular del programa tenga aprobado. Esto se puede implementar hoy: un proyecto ITAR permite publicar y firmar, pero desactiva la carga de adjuntos.

---

## 6. Responsabilidad de la plataforma

El objetivo de diseño es que la plataforma sea **intermediario tecnológico neutral**, no custodio ni parte. Se sostiene con cuatro decisiones:

1. **Declaración expresa en el convenio** (declaración III inciso b y cláusula décima tercera): la plataforma no es parte, no adquiere derechos sobre la información y no responde por el incumplimiento de las partes.
2. **Sin acceso automático de la administración** al material confidencial. Reducir el acceso reduce la exposición: no se puede filtrar lo que no se puede abrir.
3. **Los archivos nunca se sirven como estáticos.** Toda descarga pasa por una ruta que verifica el NDA y registra el acceso.
4. **No arbitrar disputas.** Si un taller denuncia una violación, la plataforma entrega las constancias a las partes y, en su caso, a la autoridad; no determina quién tiene razón.

Riesgo residual a cubrir contractualmente: que un taller demande a la plataforma por una filtración causada por otro taller. Se mitiga con la limitación de responsabilidad de los términos de uso y, en su momento, con seguro de responsabilidad civil profesional / ciber.

---

## 7. Datos personales

Aplica la **Ley Federal de Protección de Datos Personales en Posesión de los Particulares publicada en el DOF el 20 de marzo de 2025 y vigente desde el 21 de marzo de 2025**, que abrogó la ley de 2010.

Cambios que importan:

- **Desapareció el INAI.** La autoridad es ahora la **Secretaría Anticorrupción y Buen Gobierno**, dependiente del Ejecutivo federal.
- El aviso de privacidad debe **ponerse a disposición desde el momento en que se recaban** los datos.
- El reglamento de la nueva ley seguía pendiente al momento de escribir esto: hay que monitorear su publicación.

Punto fino propio de esta plataforma: **la constancia de firma de un NDA no puede cancelarse a solicitud del titular** mientras subsista la obligación que documenta. Contiene datos personales (nombre, cargo, IP), pero es prueba de un acto jurídico entre dos empresas y de las medidas de protección de un secreto de un tercero. Su conservación se ampara en el cumplimiento de obligaciones legales y contractuales. Esto está redactado así en el aviso de privacidad (`content/legal/privacidad.md`) y hay que sostenerlo ante una eventual solicitud ARCO.

---

## 8. Recomendaciones — qué hacer, en orden

### Antes de operar con talleres reales

**R-1. Contratar un prestador de servicios de certificación para constancias NOM-151.**
El sello propio prueba integridad frente a nosotros mismos; una constancia de conservación emitida por un tercero acreditado prueba la fecha frente a un juez. El esquema ya tiene los campos `nom151ReceiptPath` y `nom151IssuedAt` esperando. Proveedores del mercado mexicano: Mifiel, Seguridata, Advantage Security, entre otros. Es el cambio con mejor relación costo/beneficio probatorio.

**R-2. Revisión de la plantilla por abogado mexicano.**
`prisma/templates/nda-estandar-v1.md` es un borrador serio y fundamentado, no un documento firmado por abogado. Puntos a revisar con prioridad: monto de la pena convencional (por defecto $50,000 MXN — debe ser proporcional para no ser reducible judicialmente conforme al art. 1843 CCF), la cláusula de no-abordaje del cliente final (riesgo de leerse como restricción a la competencia), y la vigencia por defecto de 36 meses.

**R-3. Versionar y congelar la plantilla.**
Ya está implementado: `NdaTemplate` es inmutable y editar significa crear una versión nueva. La regla operativa es no tocar el archivo en disco de una versión ya usada. El seed lo advierte si detecta un hash distinto.

**R-4. Verificación de facultades para firmar.**
Hoy el firmante *declara* que tiene facultades. Es defendible —y es lo que hacen la mayoría de las plataformas—, pero para proyectos de alto valor conviene subir el estándar: solicitar acta constitutiva y poder notarial al verificar el taller, y marcar en el perfil quién quedó acreditado como representante legal. El campo `canSignLegal` ya existe; falta el flujo de verificación documental.

**R-5. Procedimiento escrito ante denuncia de violación de NDA.**
Definir antes de necesitarlo: quién recibe la denuncia, en cuánto tiempo se entregan las constancias a las partes, en qué casos se suspende un taller, y la regla de que la plataforma no determina culpabilidad. Sin esto, la primera disputa se maneja improvisando.

### Control de exportación

**R-6. Desactivar la carga de adjuntos en proyectos marcados ITAR** hasta tener residencia de datos y control de acceso por persona. Permitir publicar, firmar el NDA y coordinar; el CAD controlado va por el canal aprobado del titular del programa. Es un cambio pequeño en `createRfqAction` y en la UI del formulario, con un beneficio de riesgo desproporcionado.

**R-7. Screening del taller antes de habilitar acceso ITAR.**
Cruzar contra las listas restringidas de EE. UU. (Consolidated Screening List) y exigir declaración de registro DDTC cuando aplique. Hoy `itarRegistered` es autodeclarado.

**R-8. Al migrar a Supabase, fijar la región y documentarla.**
Si más adelante se aloja información controlada, la región del proyecto y quién administra la base son parte del análisis de cumplimiento. Decidirlo antes de migrar, no después.

### Datos personales y operación

**R-9. Completar el aviso de privacidad** con la razón social, domicilio y correo reales del operador del clúster (`content/legal/privacidad.md` los tiene marcados como pendientes), y publicarlo antes del primer registro real.

**R-10. Monitorear el reglamento de la LFPDPPP 2025** y ajustar el aviso cuando se publique.

**R-11. Política de retención escrita**, coherente con lo que ya declara el aviso: constancias mientras subsista la obligación; datos de cuenta según prescripción.

**R-12. Endurecer la seguridad antes de producción.** El estado actual es adecuado para desarrollo pero no para operar: rotar `AUTH_SECRET`, forzar HTTPS, agregar límite de intentos de inicio de sesión, verificación de correo, y cifrado en reposo de los archivos. Detalle en `docs/PENDIENTES.md`.

---

## 9. Lo que este proyecto **no** resuelve

Para que quede explícito y nadie asuma de más:

- No hay integración con e.firma del SAT (el esquema la contempla; el flujo no existe).
- No hay constancia NOM-151 de tercero.
- No hay verificación documental de facultades del firmante.
- No hay screening de listas restringidas de EE. UU.
- No hay marca de agua dinámica en los archivos descargados (el campo `watermarkOnDownload` existe, la implementación no).
- No hay cifrado en reposo de los archivos subidos.
- El texto de los tres documentos legales publicados es un borrador fundamentado, sujeto a revisión profesional.

---

## Fuentes consultadas

- [Ley Federal de Protección a la Propiedad Industrial — Justia México](https://mexico.justia.com/federales/leyes/ley-federal-de-proteccion-a-la-propiedad-industrial)
- [Código de Comercio — Cámara de Diputados (PDF)](http://www.diputados.gob.mx/LeyesBiblio/pdf/CCom.pdf)
- [Comercio electrónico y mensajes de datos — Justia México](https://mexico.justia.com/derecho-mercantil/comercio-electronico/)
- [Fundamento legal de la firma electrónica en México — Mifiel](https://blog.mifiel.com/fundamento-legal-legislacion-fiel/)
- [NOM-151: qué es y cómo cumplirla en contratos digitales — Mifiel](https://blog.mifiel.com/nom-151/)
- [Validez jurídica de la firma electrónica en México — ZapSign](https://zapsign.co/legal-validity/mexico)
- [Ley de Firma Electrónica Avanzada vs. Código de Comercio — Docusign](https://www.docusign.com/es-mx/blog/Firma-Electronica-Avanzada)
- [Acuerdo de confidencialidad (NDA) en México — Widú Legal](https://widulegal.com/mx/blog/acuerdo-de-confidencialidad-nda-en-mexico)
- [Qué es un secreto industrial y cómo se protege en México](https://yaregistrala.net/que-es-un-secreto-industrial-y-como-se-protege-en-mexico/)
- [Nueva Ley Federal de Protección de Datos Personales — Greenberg Traurig (PDF)](https://www.gtlaw.com/-/media/files/insights/alerts/2025/3/alerta-gt_nueva-ley-federal-de-proteccion-de-datos-personales-en-posesion-de-los-particulares.pdf)
- [Nueva LFPDPPP — KPMG México](https://kpmg.com/mx/es/home/tendencias/2025/04/flash-nueva-ley-federal-de-proteccion-de-datos-personales-en-posesion-de-los-particulares.html)
- [Protección de datos tras la desaparición del INAI](https://grupoanimal.mx/explicaciones/proteccion-datos-personales-inai)
- [What Are Export Controls? ITAR & EAR Explained — Axiom](https://www.axiomlaw.com/blog/export-controls-itar-ear-explained)
- [Common ITAR Violations in Aerospace Supply Chains](https://precisionam.com/articles/quality-compliance/common-itar-violations-aerospace-manufacturing/)
- [ITAR & EAR Compliance for Multinationals: A SaaS Guide — Stratokey](https://www.stratokey.com/blog/itar-ear-compliance-multinationals-saas)
