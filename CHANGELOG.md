# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versiones con [SemVer](https://semver.org/lang/es/).

## [Unreleased]

### Añadido

- Fase 0: definición del MVP, wireframes, fuentes de factores de emisión y ADR 0001-0007.
- Fase 2: registro, login, logout, refresh token rotado en cookie `httpOnly` con detección de reutilización, recuperación de contraseña por correo (Resend, o log en desarrollo), perfil con país y preferencias, exportación y borrado de cuenta; rutas protegidas en el cliente y limitación de intentos por IP.
- Fase 1: monorepo pnpm, ESLint, Prettier, Husky, lint-staged, commitlint, pruebas base con Vitest, CI en GitHub Actions, Dockerfiles y docker-compose, README y contribución.
