# Política de confidencialidad y NDA

*Última actualización: agosto de 2026. Documento operativo del Clúster de Manufactura de Chihuahua.*

Esta página explica, en lenguaje claro, cómo funciona la confidencialidad en la plataforma y en qué se apoya jurídicamente. No sustituye la asesoría de tu abogado.

---

## 1. Por qué existe esto

En manufactura, la información que se intercambia para cotizar **es el activo**: un plano con tolerancias, una hoja de proceso o la identidad del cliente final valen tanto como la pieza. Cuando un taller pide cotización a otro, entrega justamente eso.

En México esa información se protege como **secreto industrial**, figura regulada en los artículos 163 a 172 de la **Ley Federal de Protección a la Propiedad Industrial**. La protección tiene una condición decisiva: el titular debe haber adoptado **medios y sistemas razonables** para mantenerla confidencial. Un secreto industrial no se registra ante el IMPI; lo que se acredita son las medidas.

Dicho de otro modo: si mandas planos por correo, sin convenio y sin control de quién los abrió, tienes muy poco que reclamar. Toda la mecánica de esta plataforma existe para producir esa evidencia.

## 2. Qué es público y qué no

Cuando un proyecto se marca como confidencial:

- **Siempre es público** que el proyecto exige NDA, cuál es la vigencia de la obligación y si hay control de exportación. Nadie debería descubrir que hay un NDA después de invertir horas.
- **Nunca es público**, hasta que se firma: el detalle técnico, las partidas marcadas como confidenciales, los archivos adjuntos y las respuestas técnicas asociadas.

## 3. Cómo se firma

La aceptación es electrónica, dentro de la plataforma:

1. Se muestra el **texto íntegro** del convenio, ya personalizado con los datos de ambas empresas.
2. El botón de firma permanece **deshabilitado hasta recorrer el documento completo**.
3. Quien acepta declara su nombre, cargo, razón social y RFC, y **confirma expresamente que tiene facultades** para obligar a la empresa.
4. Se marcan dos casillas separadas: una para las facultades y otra para la aceptación del convenio.

Al enviar, el sistema conserva:

- El **texto exacto** que se aceptó, no la plantilla.
- Su huella **SHA-256**: si se cambia una sola letra, la huella no reproduce.
- Fecha y hora, dirección IP, agente de usuario y cuenta que aceptó.
- Una **bitácora del acto de firma** paso por paso, y un sello encadenado sobre todo lo anterior.

## 4. Fundamento legal de la firma electrónica

- **Artículo 89 bis del Código de Comercio**: no se niegan efectos jurídicos, validez ni fuerza obligatoria a la información por estar contenida en un mensaje de datos.
- **Artículo 90 del Código de Comercio**: el mensaje de datos se presume del emisor cuando se envía usando los medios de identificación asignados —claves o contraseñas—. Es la base para atribuir la aceptación a la cuenta que la realizó.
- **Artículos 1803 y 1834 bis del Código Civil Federal**: el consentimiento expresado por medios electrónicos es consentimiento expreso, y el requisito de firma se cumple por medios electrónicos atribuibles a las partes.
- **Artículo 93 del Código de Comercio**: cuando la ley exija forma escrita, el mensaje de datos la satisface si la información es accesible para ulterior consulta.
- **NOM-151-SCFI-2016**: norma que rige la conservación íntegra de mensajes de datos.

La firma electrónica **simple** es válida y admisible. Lo que cambia con una firma avanzada es la carga de la prueba: la avanzada se presume atribuida al titular, mientras que en la simple, ante una negativa, corresponde a quien la invoca demostrar la atribución. Por eso la plataforma conserva evidencia redundante.

## 5. Papel de la plataforma

El convenio se celebra **entre los dos talleres**. La plataforma no es parte.

- No adquiere derechos sobre la información confidencial de nadie.
- No accede al material técnico protegido de las partes. Ni siquiera la administración del clúster obtiene acceso automático a los archivos bajo NDA: puede ver metadatos y bitácoras, no los planos.
- Su función es mostrar el texto, conservar la constancia y controlar el acceso.

## 6. Control de exportación (ITAR / EAR)

Buena parte de la manufactura de Chihuahua es proveedora de cadenas aeroespaciales y de defensa de Estados Unidos. Cuando los datos técnicos provienen de esos programas:

- El **ITAR** (22 C.F.R. §§ 120-130) y el **EAR** (15 C.F.R. §§ 730-774) siguen a la información, no a la geografía. Compartir un plano controlado con una persona no autorizada es una transferencia regulada aunque ocurra íntegramente en Chihuahua.
- Un NDA mexicano **no sustituye** el cumplimiento de esas reglas.

Por eso quien publica debe declarar el régimen aplicable, la declaración activa el NDA de forma obligatoria y se advierte a cada taller antes de firmar. La responsabilidad de verificar que el destinatario puede recibir esos datos es de quien los comparte, no de la plataforma.

## 7. Qué te obliga al firmar

Resumen orientativo; el texto que rige es el del convenio:

- Usar la información **solo** para cotizar y, en su caso, ejecutar el trabajo.
- No divulgarla; limitar el acceso a quien tenga necesidad real de conocerla.
- **No subcontratar** sin autorización previa por escrito.
- **No hacer ingeniería inversa** de las piezas ni fabricarlas por cuenta propia.
- No abordar directamente al cliente final que conociste por esta vía.
- Devolver o destruir la información al terminar.
- Responder por pena convencional y por daños en caso de incumplimiento, además de las acciones civiles y penales que procedan.

## 8. Conservación

Las constancias de firma y las bitácoras de acceso se conservan mientras subsista la obligación de confidencialidad y, al menos, durante el plazo de prescripción de las acciones correspondientes. Se conservan aunque el taller cause baja de la plataforma: son evidencia de un acto entre terceros, no datos de la cuenta.
