# Revisión de seguridad, dependencias y accesibilidad (Fase 9)

Alcance: código del repositorio en el estado de la Fase 8, revisado por lectura, búsqueda de patrones de riesgo y pruebas automáticas. **No es una auditoría externa ni una prueba de penetración.** Una revisión independiente antes de abrir la beta a personas externas sigue recomendada.

## 1. Dependencias

Resultado de `pnpm audit` al cierre de la fase:

| Alcance                          | Antes                                                                 | Ahora                              | Cómo                                                                                                                                             |
| -------------------------------- | --------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Producción (`pnpm audit --prod`) | 2 avisos (1 moderado, 1 bajo) en `glob` vía `@sentry/bundler-plugins` | **Sin vulnerabilidades conocidas** | Override `@sentry/bundler-plugins>glob` a `^15.0.14` en `package.json`                                                                           |
| Desarrollo (`pnpm audit`)        | 21 avisos (3 críticos, 4 altos)                                       | 14 avisos (2 críticos, 2 altos)    | Overrides `mongodb-memory-server-core>mongodb` a `7.10.1` (elimina los avisos de `mongodb`) y `jsdom>parse5` a `^8.1.1` (elimina el de `parse5`) |

La CI ejecuta `pnpm audit --prod --audit-level=high`, así que **el gate actual pasa**. Los avisos restantes son de herramientas de desarrollo y no llegan al despliegue:

| Aviso                                                                                 | Gravedad        | Origen                                  | Decisión pendiente                                                                                                                                               |
| ------------------------------------------------------------------------------------- | --------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tinypool` (prototype pollution → RCE en `run()`)                                     | crítica         | Vitest 3.2.7                            | Solo se corrige en Vitest 4.x. Requiere migración de la suite (cambio mayor).                                                                                    |
| `@vitest/mocker`, `vitest` (ruta de lectura arbitraria, inyección de código en mocks) | moderada        | Vitest 3.2.7                            | Misma migración a Vitest ≥ 4.1.12.                                                                                                                               |
| `glob`, `minimatch`                                                                   | moderada / baja | `test-exclude` de `@vitest/coverage-v8` | Se corrigen al migrar Vitest.                                                                                                                                    |
| `xlsx` 0.18.5 (prototype pollution, ReDoS)                                            | alta            | Script `build-factors` del servidor     | **Sin versión parcheada en npm.** Opciones: sustituir el lector de hojas de cálculo o ejecutar el script solo con datos oficiales ya descargados y documentados. |
| `csv-parse` 5.6.0 (prototype replacement)                                             | moderada        | Servidor (herramientas de importación)  | Subir a `csv-parse` ≥ 7.0.2 (cambio mayor, revisar scripts de importación).                                                                                      |

Ninguno de estos avisos afecta a las peticiones de usuarios en producción, pero conviene resolverlos antes de la beta abierta.

## 2. Revisión OWASP Top 10 (2021)

| Categoría                       | Controles verificados                                                                                                                                                                                                                                                                                                                         | Estado                                                                                                           |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **A01 Control de acceso**       | `requireAuth` en rutas privadas; `requireAdmin` comprueba el rol en el token **y** en la base de datos (revocación inmediata); las consultas de cálculos, historial y perfil usan el `sub` del token, no datos del cliente; los identificadores se validan como ObjectId antes de consultar.                                                  | Correcto. Acceso cruzado entre cuentas probado en el listado y el borrado de cálculos (`carbon.routes.test.ts`). |
| **A02 Fallos criptográficos**   | bcrypt (coste en `auth.service.ts`); refresh token opaco de 256 bits guardado como SHA-256 y rotado en cada uso; JWT HS256 con secreto de al menos 32 caracteres; en producción se rechaza el secreto de desarrollo (`config/env.ts`).                                                                                                        | Correcto.                                                                                                        |
| **A03 Inyección**               | Toda entrada del cuerpo, la query y los parámetros pasa por Zod; sin `$where`, `eval` ni consultas construidas con texto; la búsqueda de la biblioteca escapa la expresión regular (`escapeRegex`). En el cliente no hay `dangerouslySetInnerHTML`; los popups del mapa se construyen con `textContent`.                                      | Correcto.                                                                                                        |
| **A04 Diseño inseguro**         | Límite de intentos en login y registro (`express-rate-limit`); el registro de recuperación responde igual exista o no el correo.                                                                                                                                                                                                              | Límite general por IP para toda `/api` (`API_RATE_LIMIT_MAX`, 300 por 15 minutos), además del de sesión.         |
| **A05 Configuración**           | `helmet`; CORS limitado al origen del cliente con credenciales; cuerpo JSON limitado a 100 kB; el manejador de errores nunca expone el stack en producción; cabeceras en `vercel.json` (`nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`).                                                                                          | Parcial: sin CSP en la web (H3) y sin reenvío de `/api` en `vercel.json` (H1).                                   |
| **A06 Componentes vulnerables** | Ver sección 1.                                                                                                                                                                                                                                                                                                                                | Producción limpia; desarrollo con avisos documentados.                                                           |
| **A07 Autenticación**           | Contraseña de 8 a 128 caracteres y **máximo 72 bytes UTF-8** (corregido en esta fase: bcrypt ignora los bytes posteriores a 72, así que una contraseña más larga se truncaba en silencio). Protección CSRF en endpoints con cookie mediante cabecera `X-Requested-With`. Cookie `httpOnly`; el access token solo vive en memoria del cliente. | Corregido; ver H5 para el inicio de sesión.                                                                      |
| **A08 Integridad**              | Instalación con `--frozen-lockfile` en Vercel; Husky y commitlint en local; CI en GitHub Actions.                                                                                                                                                                                                                                             | Correcto. No hay firma de artefactos.                                                                            |
| **A09 Registro y monitoreo**    | pino redacta cabeceras de autorización y cookies, contraseñas y tokens; Sentry quita las cabeceras de sesión, las cookies y el cuerpo de cada petición antes de enviar (`core/monitoring.ts`); el token de recuperación viaja en el cuerpo, no en la URL.                                                                                     | Correcto. Cada acción del panel queda en `adminevents` con autor, objetivo y fecha (H7).                         |
| **A10 SSRF**                    | El servidor solo llama a URLs fijas (GBIF, Resend). La fuente de calidad del aire no está implementada.                                                                                                                                                                                                                                       | Correcto.                                                                                                        |

## 3. Hallazgos abiertos

Ordenados por prioridad para la beta. Ninguno se resuelve sin decisión de la persona responsable.

- **H1. Despliegue entre sitios (bloqueante para producción).** La cookie de refresh es `SameSite=Lax`. Si la web (`*.vercel.app`) y la API (`*.onrender.com`) son sitios distintos, el navegador no envía la cookie en las peticiones de refresco y la sesión no se mantiene. `vercel.json` tampoco reenvía `/api` a Render. Opciones, en orden de preferencia: (a) dominio propio con `app.<dominio>` y `api.<dominio>` (ADR 0002, `docs/beta.md`); (b) reenvío `/api/(.*)` → Render en `vercel.json`, que requiere la URL definitiva de Render. Sin una de las dos, no abrir la beta.
- **H2. Resuelto: límite general por IP para `/api`.** 300 peticiones por 15 minutos por defecto, configurable con `API_RATE_LIMIT_MAX`. Se aplica además del límite de intentos de sesión, y la prueba `app.rate-limit.test.ts` comprueba el 429.
- **H3. Sin Content-Security-Policy en la web.** Añadir CSP en `vercel.json` exige listar los orígenes de teselas, Sentry y la API. Propuesta: CSP en modo informe primero.
- **H4. Dependencias de desarrollo.** Ver sección 1.
- **H5. Inicio de sesión sin límite de 72 bytes.** El login acepta hasta 128 caracteres y bcrypt compara solo los 72 primeros bytes. No deja entrar a nadie sin la contraseña completa, pero no es coherente con el registro. No cambiar el login evita bloquear cuentas existentes; si se quiere uniformar, hacerlo con un mensaje claro.
- **H6. Resuelto (corrección de esta revisión).** Antes de la revisión lo describí como pendiente, y era incorrecto: el acceso cruzado ya se prueba en `carbon.routes.test.ts` (el listado no muestra cálculos ajenos y el borrado de un cálculo ajeno responde 404, sin borrarlo). Las demás rutas de usuario se identifican por el `sub` del token o no tienen identificador de objeto.
- **H7. Resuelto: registro de acciones del panel.** Cada alta, edición, borrado y publicación de retos, lugares y fichas se guarda en `adminevents` con `actorId`, `action`, `targetType`, `targetId` y `at` (fecha del servidor). El registro se hace después del cambio: si el registro falla, la petición responde error aunque el cambio ya esté guardado. Las peticiones rechazadas no dejan registro. Todavía no hay una pantalla ni un endpoint para leer el registro; se consulta en la base de datos.

## 4. Accesibilidad

Automatizado (axe-core, WCAG 2.2 AA) en `apps/client/src/components/admin/admin-forms.a11y.test.tsx`: formularios de reto (nuevo y con error), lugar y ficha natural, más un caso de control que comprueba que axe detecta un campo sin etiqueta. El contraste de color queda fuera de esas pruebas porque jsdom no calcula estilos.

Pendiente de revisión manual o con navegador real:

- Contraste de la paleta en claro y oscuro (validar con las herramientas de contraste sobre las pantallas reales).
- Navegación por teclado y lector de pantalla en el mapa de Leaflet (los marcadores son `circleMarker`; la lista accesible equivalente sí es navegable).
- Pruebas de usuario con 5 a 10 personas (Fase 5).

## 5. Pruebas de esta fase

- `pnpm audit --prod --audit-level=high`: sin vulnerabilidades conocidas.
- Servidor: 30 archivos y 187 tests en verde, incluidos los de Mongo en memoria con `mongodb` 7.10.1, el límite general de `/api` y el registro del panel.
- Cliente: suite completa en verde, incluidos los 5 tests de accesibilidad.
- `packages/shared`: prueba del límite de 72 bytes UTF-8, con caracteres ASCII y multibyte.
