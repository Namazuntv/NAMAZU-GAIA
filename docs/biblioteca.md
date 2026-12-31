# Biblioteca natural: flujo de importación y revisión

## Qué guarda

Una sola colección `library_entries` con el campo `kind` (`species`, `ecosystem`, `natural-area`).
Es una desviación del plan (que habla de modelos separados): la validación de cada tipo se hace
con los esquemas de `packages/shared/src/library.ts` al escribir y al leer.

Cada ficha guarda su fuente (nombre, URL y licencia), la fecha de revisión (`reviewedAt`) y el
estado (`borrador` o `publicado`). Los textos tienen versión en español (`es`) e inglés (`en`),
salvo los nombres comunes de especies, que son listas por idioma.

## Flujo

1. **Importar**: `pnpm --filter @namazu/server library:import -- --query "Puma" --limit 20`.
   Crea **borradores** a partir de la taxonomía de GBIF (CC BY 4.0). Nunca publica.
2. **Revisar**: `pnpm --filter @namazu/server library:review -- list` muestra los borradores.
3. **Publicar**: `pnpm --filter @namazu/server library:review -- publish <id>` fija la fecha de
   revisión a hoy. No hay publicación automática.

Reglas:

- El listado público (`GET /api/library`) solo devuelve fichas publicadas. El detalle de un
  borrador responde 404.
- Reimportar no cambia una ficha ya publicada (`action: "kept"`). Así el contenido revisado por
  una persona no se sobrescribe.
- La **categoría UICN** no se asigna desde GBIF. GBIF reporta estados de varias fuentes; se
  muestran como "reportado por la fuente (sin verificar)". La categoría UICN la confirma una
  persona en la fuente oficial.

## Bloqueado (requiere acción de la persona responsable)

- **WDPA (áreas protegidas)**: requiere un token de la API de Protected Planet. Sin token no hay
  importador. Antes de importar hay que revisar sus términos de uso.
- **Categoría UICN verificada**: la API de la UICN requiere registro y token (riesgo del plan).
- **50 fichas revisadas**: la redacción y revisión de fichas la hace una persona. Mientras no
  haya fichas publicadas, la biblioteca muestra su estado vacío.
- **Fichas de ecosistemas y áreas naturales**: no hay importador todavía; se crean a mano y
  revisan con el mismo flujo (la administración llega en la fase 8).
