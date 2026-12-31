# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versiones con [SemVer](https://semver.org/lang/es/).

## [Unreleased]

### Añadido

- Fase 7 (mapa y datos ambientales, parcial): mapa en `/mapa` con Leaflet que muestra las áreas naturales publicadas con ubicación (campo `location` opcional) y su lista accesible equivalente; fondo de teselas configurable con `VITE_TILE_URL`. Endpoint `GET /api/air-quality` con interfaz de fuente, caché de 15 minutos y coordenadas redondeadas; sin fuente configurada responde no disponible. Puntos de reciclaje y proveedor de calidad del aire bloqueados por decisiones o claves, documentado en `docs/mapa-y-datos-ambientales.md`.
- Fase 6 (retos y gamificación): catálogo de seis retos de conducta (transporte, alimentación, energía y residuos) sembrado por clave estable, registro diario en UTC que no cuenta dos veces el mismo día (índice único en Mongo), puntos solo en el registro que completa el reto, racha actual y más larga, página `/retos` con progreso accesible y registro "Hoy lo hice". Los registros entran en la exportación y el borrado de cuenta.
- Fase 5 (preparación de beta): configuración de despliegue (`render.yaml` para la API, `vercel.json` para la web), `TRUST_PROXY` para que el límite de intentos vea la IP real detrás de Render, registro de errores con Sentry opcional (solo con DSN y con limpieza de cabeceras, cookies, cuerpos y tokens en URL), páginas de privacidad y términos en borrador (es/en) y guía de despliegue y pruebas con personas en `docs/beta.md`.
- Fase 4: biblioteca natural con fichas de especies, ecosistemas y áreas naturales (modelo único con campo `kind`; desviación documentada en `docs/biblioteca.md`). Importador de especies desde GBIF que crea borradores (CC BY 4.0), revisión y publicación por una persona, y listado público con búsqueda, filtro de país y paginación. WDPA queda bloqueado hasta disponer de token.
- Fase 3: calculadora de huella mensual (transporte, energía, alimentación y residuos) con resultado en vivo, país para los factores (por defecto el del perfil, o promedio global), aviso cuando se usa el promedio global y fuentes con su licencia; cálculos guardados con recálculo en el servidor; historial con gráfica de totales mensuales y tabla equivalente; factores generados desde DESNZ 2026 y Ember 2025 (alimentación desde Poore y Nemecek vía OWID, licencia pendiente de verificar).
- Fase 0: definición del MVP, wireframes, fuentes de factores de emisión y ADR 0001-0007.
- Fase 2: registro, login, logout, refresh token rotado en cookie `httpOnly` con detección de reutilización, recuperación de contraseña por correo (Resend, o log en desarrollo), perfil con país y preferencias, exportación y borrado de cuenta; rutas protegidas en el cliente y limitación de intentos por IP.
- Fase 1: monorepo pnpm, ESLint, Prettier, Husky, lint-staged, commitlint, pruebas base con Vitest, CI en GitHub Actions, Dockerfiles y docker-compose, README y contribución.
