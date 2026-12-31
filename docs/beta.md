# Beta del MVP: despliegue y pruebas con personas

Esta guía prepara la beta. Varios pasos requieren cuentas, dominio o decisiones de la persona
responsable; están marcados como **[acción de la persona responsable]**.

## 1. Piezas y dónde viven

| Pieza                  | Dónde                                | Configuración                               |
| ---------------------- | ------------------------------------ | ------------------------------------------- |
| Base de datos          | MongoDB Atlas (cluster M0 gratuito)  | `MONGODB_URI`                               |
| API (Express)          | Render, con `render.yaml`            | variables del panel de Render               |
| Aplicación web (React) | Vercel, con `vercel.json` en la raíz | `VITE_API_URL` en el panel de Vercel        |
| Correo de recuperación | Resend                               | `RESEND_API_KEY`, `MAIL_FROM`               |
| Errores (opcional)     | Sentry                               | `SENTRY_DSN` (API), `VITE_SENTRY_DSN` (web) |

Dominio propio con subdominios (plan, riesgos): `app.<dominio>` para la web y `api.<dominio>`
para la API. Así la cookie de sesión es de mismo sitio y el navegador la envía.

## 2. Pasos de despliegue

1. **[acción de la persona responsable]** Crear el cluster en MongoDB Atlas, un usuario de base
   de datos y la cadena de conexión. Permitir el acceso desde Render (en el plan gratuito la IP
   no es fija). Guardar la cadena como `MONGODB_URI`.
2. **[acción de la persona responsable]** Crear un Blueprint en Render desde el repositorio. Usa
   `render.yaml`. Completar `MONGODB_URI`, `CLIENT_ORIGIN` (`https://app.<dominio>`), `MAIL_FROM`
   y, si existe, `RESEND_API_KEY` y `SENTRY_DSN`. `JWT_SECRET` se genera solo.
3. **[acción de la persona responsable]** Importar el repositorio en Vercel. La raíz es la del
   repositorio (`vercel.json` ya define build y salida). Definir `VITE_API_URL=https://api.<dominio>/api`
   y, si existe, `VITE_SENTRY_DSN`. Este valor se fija al compilar: si cambia, hay que volver a desplegar.
4. **[acción de la persona responsable]** Dominios: `app.<dominio>` en Vercel y `api.<dominio>`
   en Render, con los registros DNS que indique cada panel.
5. **[acción de la persona responsable]** Resend: verificar el dominio (registros SPF y DKIM) y
   fijar `MAIL_FROM`. Sin dominio verificado no se envían correos de recuperación.
6. Cargar la biblioteca: las fichas se importan como borradores y se publican tras revisión
   (ver `docs/biblioteca.md`). Sin fichas publicadas, la biblioteca muestra su estado vacío.

## 3. Lista de verificación tras desplegar

- [ ] `GET https://api.<dominio>/api/health` responde 200 (la primera vez puede tardar ~1 minuto).
- [ ] La web carga en `https://app.<dominio>` y las rutas directas (por ejemplo `/calculadora`) funcionan.
- [ ] Registro, cierre de sesión e inicio de sesión funcionan; la cookie `ng_rt` es `Secure` y `HttpOnly`.
- [ ] Guardar un cálculo y verlo en el historial; borrar un cálculo.
- [ ] Exportar datos y borrar la cuenta desde el perfil.
- [ ] Recuperación de contraseña: llega el correo y el enlace funciona una sola vez.
- [ ] La biblioteca muestra su estado vacío o las fichas publicadas, sin errores.
- [ ] Las páginas de privacidad y términos se ven con el aviso de borrador.
- [ ] Demasiados intentos de inicio de sesión devuelven 429 (el límite cuenta la IP real).
- [ ] Un error provocado llega a Sentry sin contraseñas ni cookies (si está activado).

## 4. Pruebas con 5 a 10 personas

Objetivo: comprobar que una persona nueva entiende la app y completa las tareas sin ayuda.

**Antes de empezar**: pedir permiso para tomar notas. Los informes usan seudónimos
(P1, P2, …) y no guardan correos ni datos personales. Cada persona puede dejar la prueba cuando quiera.

**Tareas** (anotar si la completa sola, con ayuda o no la completa, y el tiempo):

1. Crear una cuenta y entrar.
2. Calcular la huella de un mes con transporte y electricidad, y explicar qué significa el resultado.
3. Guardar el cálculo y encontrarlo en el historial.
4. Encontrar de dónde sale un factor de emisión y su licencia.
5. Descargar sus datos y, si lo desea, borrar su cuenta.
6. Buscar una especie en la biblioteca.

**Cuestionario** (escala 1–5, y dos preguntas abiertas):

- Entendí para qué sirve la calculadora.
- Confío en las estimaciones que muestra.
- Encontré fácil guardar y revisar mis cálculos.
- La app se entiende en el idioma que elegí.
- Tomaría esta herramienta de nuevo.
- ¿Qué fue lo primero que te confundió?
- ¿Qué cambiarías primero?

Resultados: se registran en `docs/beta-resultados.md` (plantilla por completar tras cada sesión).

## 5. Bloqueado (no lo puede resolver el código)

- **Despliegue real, dominio, cuentas de Atlas, Render, Vercel, Resend y Sentry**: requieren
  cuentas y datos de pago o identidad de la persona responsable.
- **Política de privacidad y términos**: el texto es un borrador. Lo debe revisar una persona con
  conocimientos de protección de datos (RGPD si hay usuarios en la UE). Faltan responsable del
  tratamiento y contacto.
- **Pruebas con 5 a 10 personas**: requieren reclutarlas y su consentimiento.
- **Verificación de Docker**: no hay Docker en el equipo de desarrollo; los Dockerfiles no están
  probados.
- **Plan de pago de Render**: el plan gratuito duerme el servicio; evaluarlo si la beta lo exige.
