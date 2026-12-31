# NAMAZU-GAIA

Aplicación web para medir tu huella de carbono personal, entender qué acciones priorizar y explorar ecosistemas, biodiversidad y áreas naturales de todo el mundo.

> Estado: en desarrollo (MVP). Ver [PLAN.md](PLAN.md) y el [CHANGELOG](CHANGELOG.md).

## Stack

| Capa          | Tecnología                                                                     |
| ------------- | ------------------------------------------------------------------------------ |
| Frontend      | React 19, Vite, TypeScript, Tailwind CSS v4, TanStack Query, Zustand, Recharts |
| Backend       | Node.js 22, Express 5, TypeScript, Mongoose                                    |
| Base de datos | MongoDB 7 (Atlas en producción)                                                |
| Validación    | Zod en `packages/shared`                                                       |
| Pruebas       | Vitest, Testing Library, Supertest                                             |
| Calidad       | ESLint, Prettier, Husky, lint-staged, commitlint                               |
| CI/CD         | GitHub Actions, Docker                                                         |

## Estructura

```
apps/client      React + Vite
apps/server      Express + TypeScript
packages/shared  Esquemas y tipos Zod compartidos
docs/            MVP, wireframes, factores de emisión, ADR
infra/docker/    Dockerfiles y docker-compose
```

## Requisitos

- Node.js 22 (ver `.nvmrc`)
- pnpm 9 (`corepack enable` o `npm i -g pnpm@9`)
- Docker (opcional, para entorno completo)

## Instalación local

```bash
pnpm install
cp .env.example .env       # completa los valores
pnpm build                 # compila packages/shared primero
pnpm dev:server            # API en http://localhost:4000
pnpm dev:client            # Cliente en http://localhost:5173
```

Con Docker:

```bash
docker compose -f infra/docker/docker-compose.yml up --build
```

## Comandos

| Comando              | Qué hace                               |
| -------------------- | -------------------------------------- |
| `pnpm lint`          | ESLint en todo el repositorio          |
| `pnpm format:check`  | Revisa formato con Prettier            |
| `pnpm typecheck`     | Comprueba tipos en todos los paquetes  |
| `pnpm build`         | Compila paquetes y aplicaciones        |
| `pnpm test`          | Ejecuta todas las pruebas              |
| `pnpm test:coverage` | Pruebas con cobertura y umbral del 80% |

## Convenciones

- Commits con [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`…). Se valida con commitlint.
- Ramas cortas: `feat/calculadora-transporte`, `fix/login-cookie`.
- Versionado semántico y [CHANGELOG.md](CHANGELOG.md).
- Decisiones de arquitectura en [docs/adr](docs/adr/).

## Fuentes de datos y atribución

Los factores de emisión y los datos de biodiversidad citan su fuente y licencia. Ver [docs/factores/README.md](docs/factores/README.md).

## Licencia

Por definir. El repositorio es privado hasta decisión del autor ([ADR 0005](docs/adr/0005-repositorio-privado.md)).
