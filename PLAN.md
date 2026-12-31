# Plan de proyecto: NAMAZU-GAIA

Este documento define la visión, el alcance, la arquitectura, las fases y las decisiones pendientes del proyecto. Supone un desarrollador trabajando solo. Las duraciones son semanas de trabajo enfocado y se revisan al inicio de cada fase según el tiempo disponible.

## 0. Contexto y objetivos

**Temática:** medio ambiente y naturaleza.

**Objetivo del proyecto:** una aplicación web profesional, construida con el stack MERN y con calidad de producción, que sirva como proyecto insignia del portafolio de su autor.

**Qué significa "profesional" en este proyecto:**
- Despliegue público con dominio propio, no solo en local.
- Pruebas automatizadas, CI en cada PR y lint sin errores.
- Seguridad revisada según OWASP y accesibilidad WCAG 2.1 AA.
- README completo, con capturas, instrucciones de instalación y arquitectura.
- Historial de cambios (`CHANGELOG.md`) y versiones etiquetadas.
- Diseño cuidado en modo claro y oscuro, con responsive.

**Pendiente de confirmar:**
- Público objetivo (supuesto: personas de cualquier país interesadas en el medio ambiente y la naturaleza, sin conocimientos técnicos).
- Experiencia previa del autor con MERN (no indicada; el plan asume conocimientos básicos de React y Node).

**Confirmado:**
- Alcance geográfico global: todo el planeta, sin limitarse a un país.
- Temas: ecosistemas, biodiversidad y áreas naturales desde el MVP.
- Idioma: español e inglés desde el inicio.

## 1. Visión

NAMAZU-GAIA es una web que ayuda a las personas a medir su huella de carbono personal, entender qué acciones les conviene priorizar, llevar un historial de su progreso y conocer los ecosistemas, la biodiversidad y las áreas naturales de cualquier parte del mundo.

**Alcance del MVP:**
- Registro, login y perfil.
- Calculadora de huella (transporte, energía, alimentación, residuos).
- Historial de cálculos con gráficas de evolución.
- Biblioteca natural: fichas de ecosistemas, especies y áreas naturales protegidas, con búsqueda y filtros. El contenido se redacta y revisa, y cada ficha cita su fuente.

**Después del MVP:** retos con racha y puntos, mapa de áreas naturales y de puntos de reciclaje, calidad del aire, panel de administración.

**Fuera de alcance:** pagos, app móvil nativa, machine learning.

## 2. Requisitos

**Funcionales (MVP):**
- Registro, login, logout y recuperación de contraseña.
- Perfil con preferencias, incluido el país de residencia. La calculadora usa factores de emisión de ese país cuando existan datos; si no, usa el promedio global y lo indica en el resultado.
- Calculadora por categoría con cálculo en kg de CO₂e.
- Historial y gráficas de evolución (Recharts).
- Biblioteca natural: listado con búsqueda y filtros por tipo (ecosistema, especie, área protegida) y por región. Cada ficha muestra su fuente y fecha de revisión.
- Interfaz y contenido en español e inglés, con selector de idioma. Cada ficha de la biblioteca tiene versión en ambos idiomas.

**No funcionales:**
- Accesibilidad WCAG 2.1 AA.
- Diseño responsive y modo oscuro desde el inicio.
- Primera carga menor a 2 s en 4G (sin contar el arranque en frío del API).
- Seguridad según OWASP Top 10.
- Cobertura de pruebas de al menos 80% en la lógica de negocio.

## 3. Stack

| Capa | Tecnología | Motivo |
|---|---|---|
| Frontend | React + Vite + TypeScript | Rápido y tipado |
| Estilos | Tailwind CSS + shadcn/ui | Consistencia sin diseñar cada componente |
| Estado y datos | TanStack Query + Zustand | Caché de servidor y estado global ligero |
| Gráficas | Recharts | Responsivas y simples |
| Backend | Node.js LTS + Express + TypeScript | Estándar del stack MERN |
| Base de datos | MongoDB Atlas + Mongoose | Modelo flexible para cálculos |
| Validación | Zod en `packages/shared` | Un solo contrato de datos |
| Auth | JWT de acceso corto + refresh token en cookie httpOnly | Sesión segura |
| Pruebas | Vitest, React Testing Library, Supertest | Cubren front y back |
| Calidad | ESLint, Prettier, Husky, lint-staged, commitlint | Código consistente |
| CI/CD | GitHub Actions | Pruebas y build en cada PR |
| Despliegue | Vercel (front), Render (API), Atlas (base) | Planes gratuitos para empezar |
| Datos de biodiversidad | GBIF API, Protected Planet (WDPA), IUCN Red List | Fuentes abiertas o de referencia, con atribución y condiciones de uso |
| Internacionalización | react-i18next | Interfaz en español e inglés desde el inicio |
| Entorno local | Docker Compose | Reproducible |

**Diferido a después del MVP o posterior:** Figma (se diseña con tokens y shadcn), Playwright (se agrega cuando haya flujos críticos que probar), OpenAPI/Swagger (cuando la API se estabilice), Sentry (se incorpora en la fase de despliegue).

## 4. Arquitectura

```
[Navegador]
    │ HTTPS
    ▼
app.tudominio.com  ──►  api.tudominio.com (Express en Render)
(React en Vercel)            │
                             ▼
                      [MongoDB Atlas]
```

**Regla de cookies:** front y API deben compartir dominio base (`app.` y `api.` del mismo dominio) para que la cookie del refresh token sea same-site y no dependa de cookies de terceros. Si no se compra dominio, la alternativa es reenviar `/api` desde Vercel al backend.

**Nota de despliegue:** el plan gratuito de Render duerme el servicio. La primera petición tras el reposo tarda más. Hay que mostrar un estado de carga en la UI.

## 5. Estructura del repositorio

Monorepo con pnpm:

```
NAMAZU-GAIA/
├── apps/
│   ├── client/              # React + Vite
│   │   └── src/             # app/, features/, components/, lib/, styles/
│   └── server/              # Express + TypeScript
│       └── src/
│           ├── config/      # env validado con Zod
│           ├── modules/     # auth, profile, carbon
│           │   └── <módulo>/  # routes, controller, service, repository, model
│           ├── middlewares/ # auth, validación, errores, rate limit
│           └── core/        # errores, logger
├── packages/
│   └── shared/              # esquemas y tipos Zod
├── docs/
│   ├── adr/                 # decisiones de arquitectura
│   └── factores/            # fuentes de factores de emisión por país
├── infra/docker/            # Dockerfiles y docker-compose
├── .github/workflows/       # ci.yml
├── README.md
├── CONTRIBUTING.md
└── CHANGELOG.md
```

**Regla del backend:** la lógica de negocio vive en `service` y no depende de Express. Así se prueba sin levantar el servidor.

## 6. Modelo de datos (MVP)

- **User:** nombre, email, passwordHash, rol (`user` | `admin`), país, preferencias, fechas.
- **EmissionFactor:** categoría, país (código ISO 3166-1; `GLOBAL` como respaldo), valor, unidad, fuente, año de vigencia. Los factores se guardan con su fuente para poder citarla.
- **CarbonEntry:** userId, categoría, entradas, kg CO₂e calculados, `factorIds` usados, fecha.
- **Ecosystem:** nombre, descripción, región, amenazas, imágenes, fuentes, fecha de revisión.
- **Species:** nombre científico, nombres comunes, grupo taxonómico, estado de conservación (IUCN), hábitat, ecosistemas relacionados, fuentes.
- **NaturalArea:** nombre, categoría de protección, país, superficie, geometría (GeoJSON), ecosistemas presentes, fuentes.

Cada ficha de contenido guarda `source` (nombre, URL, licencia) y `reviewedAt`. Los campos de texto del contenido tienen versión en español (`es`) e inglés (`en`).

Después del MVP: **Challenge**, **UserChallenge**, **EcoPlace** (GeoJSON con índice `2dsphere`).

## 7. Identidad visual

- Paleta: verde bosque `#1F6F50`, verde menta `#8FD6B0`, tierra `#B5793E`, azul agua `#2B7A9B` y neutros cálidos. Verificar contraste AA antes de usarla.
- Tipografía: una sans para títulos y una para texto.
- Tokens de color en variables CSS para modo claro y oscuro.
- Transiciones de 150–300 ms.

## 8. Fases

| Fase | Duración estimada | Entregable |
|---|---|---|
| 0. Definición | 1 semana | Fuentes globales de factores y de biodiversidad, MVP cerrado, idioma, dominio, wireframes simples |
| 1. Fundamentos | 1 semana | Monorepo, lint, tests base, CI, Docker, i18n configurado, README |
| 2. Auth y perfil | 1–2 semanas | Registro, login, refresh token, rutas protegidas, perfil |
| 3. Calculadora | 2–3 semanas | Formularios, cálculo, factores de emisión por país con respaldo global, historial y gráficas |
| 4. Biblioteca natural | 2–3 semanas | Modelos Ecosystem, Species y NaturalArea; importación de datos de GBIF y WDPA; redacción y revisión de fichas en español e inglés; listado con búsqueda y filtros |
| 5. Beta del MVP | 1 semana | Despliegue en Vercel, Render y Atlas, Sentry, pruebas de usuario con 5–10 personas |
| **Subtotal MVP** | **8–11 semanas** | |
| 6. Retos y gamificación | 1–2 semanas | Retos, progreso, racha, puntos |
| 7. Mapa y datos ambientales | 2 semanas | Mapa de áreas naturales con tiles de proveedor, puntos de reciclaje importados, calidad del aire |
| 8. Panel de administración | 1 semana | CRUD de retos, lugares y fichas naturales |
| 9. Calidad y seguridad | 1 semana | Revisión OWASP, auditoría de dependencias, accesibilidad |

**Definición de terminado:** código en rama con PR, pruebas y lint en CI, documentación actualizada y probado en staging.

## 9. Flujo con Git

- `main` protegida, sin push directo.
- Ramas cortas: `feat/calculadora-transporte`, `fix/login-cookie`.
- Conventional Commits.
- Versionado semántico con tags y `CHANGELOG.md`.
- Tablero en GitHub Projects: Backlog, En progreso, Hecho.

## 10. Seguridad

- Secretos solo en `.env` (ignorado por Git). Se versiona `.env.example`.
- Contraseñas con argon2 o bcrypt.
- Helmet, CORS restringido al dominio del front, rate limit en login y registro.
- Validación de toda entrada con Zod.
- Refresh token en cookie `httpOnly`, `Secure` y `SameSite`.
- `pnpm audit` en CI.

## 11. Privacidad y legal

- Política de privacidad y términos de uso antes de la beta.
- Los datos de huella son datos personales. Revisar las leyes de protección de datos aplicables según el país de cada usuario (por ejemplo, el RGPD si hay usuarios en la Unión Europea).
- Permitir exportar y borrar la cuenta y sus cálculos.
- Guardar solo lo necesario. No pedir ubicación exacta en el MVP.

## 12. Riesgos

| Riesgo | Mitigación |
|---|---|
| Alcance crece demasiado | MVP cerrado en fase 0; lo demás va a backlog |
| Factores de emisión imprecisos o desactualizados | Guardar fuente y año de cada factor; mostrar la fuente en la app; usar el promedio global y avisarlo cuando un país no tenga dato |
| Cookies bloqueadas entre dominios | Dominio propio con subdominios `app.` y `api.` |
| API de calidad del aire con límites | Evaluar OpenAQ y WAQI antes de la fase 7; caché en servidor |
| Licencias y atribución de datos de biodiversidad | Revisar la licencia de cada fuente antes de importarla; mostrar atribución en la app. IUCN requiere registro y token |
| Datos de biodiversidad inexactos o desactualizados | Las fichas las redacta y revisa una persona, cita la fuente y muestra la fecha de revisión |
| Arranque en frío de Render | Estado de carga en la UI; evaluar plan de pago si la beta lo exige |
| Abandono del proyecto | Commits pequeños, issues claras y README que permita retomarlo |

## 13. Costos

Verificar los planes vigentes antes de empezar: Atlas (M0 gratuito con límites), Render (plan gratuito con reposo), Vercel (plan personal) y el costo anual del dominio. Presupuesto inicial objetivo: menos de lo que cueste el dominio.

## 14. Métricas de éxito del MVP

- Al menos 50% de quienes se registran completan una calculadora.
- Al menos 30% vuelven a calcular en la segunda semana.
- Puntuación Lighthouse de accesibilidad de 90 o más.
- Cero incidentes de seguridad conocidos antes de la beta.
- Al menos 50 fichas de la biblioteca natural revisadas y con fuente citada antes de la beta.

## 15. Decisiones pendientes

1. **Visibilidad del repositorio:** público o privado. Recomendado: privado hasta el MVP.
2. **Alcance geográfico e idioma:** global, con español e inglés desde el inicio (confirmado).
3. **Calendario:** las duraciones se revisan al inicio de cada fase según el tiempo real disponible.
4. **Dominio:** compra de un dominio para `app.` y `api.`.

**Comandos para crear el repositorio** (solo después de confirmar la visibilidad y de verificar que el nombre esté libre con `gh api repos/Namazuntv/NAMAZU-GAIA`, que debe responder 404):

```bash
cd /c/DEV-NTV/Proyectos_Desarrollo_Full-Stack/NAMAZU-GAIA
git init -b main
gh repo create Namazuntv/NAMAZU-GAIA --private --source=. --remote=origin
```
