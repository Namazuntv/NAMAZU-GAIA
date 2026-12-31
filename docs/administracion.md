# Panel de administración (Fase 8)

Página `/admin`, solo para cuentas con rol `admin`. Se gestiona desde tres pestañas: retos, lugares del mapa y fichas de áreas naturales.

## Cómo se obtiene el rol

No hay alta de administradores desde la interfaz. Se promueve una cuenta ya registrada desde la línea de comandos:

```bash
pnpm --filter @namazu/server admin:promote -- --email persona@ejemplo.org
```

El script lee `MONGODB_URI` del `.env` (si existe), normaliza el correo y falla si no hay ninguna cuenta con ese correo. Para retirar el acceso, cambia el rol en la base de datos; la API lo comprueba en cada petición, así que el efecto es inmediato.

## Autorización

- `requireAuth` valida el access token (401 si falta o no es válido).
- `requireAdmin` exige `role === "admin"` en el token **y** en la base de datos. Un token emitido antes de retirar el rol deja de servir en la siguiente petición (403).
- La interfaz oculta el enlace y la página a quien no es admin, pero la API es la barrera real.

## Endpoints (`/api/admin`)

| Método | Ruta                         | Qué hace                                                           |
| ------ | ---------------------------- | ------------------------------------------------------------------ |
| GET    | `/challenges`                | Lista todos los retos, incluidos los inactivos.                    |
| POST   | `/challenges`                | Crea un reto. La clave es única: si existe, responde 409.          |
| PUT    | `/challenges/:id`            | Edita un reto. La clave no se puede cambiar.                       |
| GET    | `/places`                    | Lista todos los lugares (publicados y borradores).                 |
| POST   | `/places`                    | Crea un lugar. Cita siempre su fuente (nombre, enlace y licencia). |
| PUT    | `/places/:id`                | Edita un lugar.                                                    |
| DELETE | `/places/:id`                | Borra un lugar (204).                                              |
| GET    | `/natural-areas`             | Lista las fichas de áreas naturales, con su estado.                |
| POST   | `/natural-areas`             | Crea una ficha como borrador.                                      |
| PUT    | `/natural-areas/:id`         | Edita una ficha.                                                   |
| POST   | `/natural-areas/:id/publish` | Publica una ficha tras revisión humana.                            |
| DELETE | `/natural-areas/:id`         | Borra una ficha (204).                                             |

Los lugares publicados también se leen sin sesión en `GET /api/places` (solo publicados, máximo 500). Lo usa el mapa.

## Alcance y decisiones

- **Fichas de especies y ecosistemas**: la interfaz solo gestiona áreas naturales. La API de especies y ecosistemas sigue el importador de GBIF (Fase 4) y no tiene edición manual.
- **Lugares**: se cargan a mano, uno a uno, con su fuente citada. No hay importador: la fuente de puntos de reciclaje sigue pendiente de decisión (ver `docs/mapa-y-datos-ambientales.md`).
- **Borrado**: las acciones de borrar piden confirmación en el navegador.
- **Auditoría**: los cambios no se registran todavía en un historial propio. Queda para la Fase 9 si se decide.

## Pruebas

- `apps/server/src/modules/admin/admin.routes.test.ts`: autorización (401, 403, 403 con rol revocado en base de datos), alta, duplicado, edición con clave fija, publicación de fichas y borrado.
- `apps/server/src/modules/places/place.repository.mongo.test.ts`: índice geoespacial y coordenadas en Mongo real.
- `apps/client/src/pages/AdminPage.test.tsx`: acceso denegado a usuarios normales y alta de un reto desde el formulario.
- `apps/client/src/features/admin/api.test.ts`: método `POST` frente a `PUT` y ruta de borrado.
