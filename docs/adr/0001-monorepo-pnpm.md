# ADR 0001: Monorepo con pnpm workspaces

**Estado:** aceptada

## Contexto

El proyecto tiene un frontend (React), un backend (Express) y un paquete compartido de validación (Zod). Un solo desarrollador necesita compartir tipos y esquemas sin publicar paquetes.

## Decisión

Monorepo con pnpm workspaces: `apps/client`, `apps/server` y `packages/shared`.

## Consecuencias

- Los esquemas Zod de `packages/shared` son la única fuente de validación para cliente y servidor.
- Un solo `pnpm install` y un solo pipeline de CI.
- Se evita Turborepo por ahora; el número de paquetes no lo justifica.
