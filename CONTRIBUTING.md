# Cómo contribuir

## Flujo

1. Crea una rama corta desde `main`: `feat/…`, `fix/…`, `docs/…`.
2. Haz commits pequeños con Conventional Commits. commitlint rechaza mensajes que no cumplan.
3. Abre un PR. El CI debe pasar: formato, lint, tipos, pruebas con cobertura, build, auditoría y build de Docker.
4. `main` está protegida: no se hace push directo.

## Antes de subir cambios

```bash
pnpm install
pnpm format
pnpm lint
pnpm typecheck
pnpm build
pnpm test
```

Husky ejecuta lint-staged en cada commit y commitlint en el mensaje.

## Reglas de código

- La lógica de negocio vive en `service` y no depende de Express. Así se prueba sin levantar el servidor.
- Toda entrada se valida con Zod desde `packages/shared`.
- No se suben secretos. `.env` está ignorado; se versiona `.env.example`.
- Todo texto visible tiene versión en español e inglés (`src/i18n/locales/`).
- Cumplir WCAG 2.1 AA en componentes nuevos.

## Decisiones de arquitectura

Cambios de stack o de patrones requieren un ADR nuevo en `docs/adr/`.
