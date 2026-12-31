# ADR 0006: Hash de contraseñas con bcryptjs

**Estado:** aceptada

## Contexto

El plan permite argon2 o bcrypt. Argon2 con el paquete nativo requiere compilación en Windows, Linux y en CI.

## Decisión

`bcryptjs` (implementación en JavaScript puro de bcrypt), coste 12. No requiere compilación nativa y funciona igual en todos los entornos.

## Consecuencias

- Si el coste de CPU es un problema en producción, se evalúa argon2 con `@node-rs/argon2`, que no requiere compilación.
