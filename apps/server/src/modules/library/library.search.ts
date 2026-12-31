import type { LibraryKind } from "@namazu/shared";
import type { LibraryRecord } from "./library.repository.js";

/** Rutas de los campos donde busca el texto libre, por tipo de ficha (para consultas en Mongo). */
export function searchPaths(kind: LibraryKind): string[] {
  return kind === "species"
    ? ["fields.scientificName", "fields.commonNames.es", "fields.commonNames.en"]
    : ["fields.name.es", "fields.name.en"];
}

/** Textos sobre los que se busca, con la misma forma que `searchPaths`. */
export function searchableTexts(record: LibraryRecord): string[] {
  const fields = record.fields;
  if (record.kind === "species") {
    const names = fields.commonNames as { es: string[]; en: string[] };
    return [String(fields.scientificName), ...names.es, ...names.en];
  }
  const name = fields.name as { es: string; en: string };
  return [name.es, name.en];
}

/**
 * Predicado en memoria equivalente a la consulta de Mongo: sin distinguir mayúsculas,
 * sin normalizar acentos. El país solo aplica a fichas que lo tienen (áreas naturales).
 */
export function matchesSearch(record: LibraryRecord, q?: string, country?: string): boolean {
  if (country !== undefined && record.fields.countryCode !== country) return false;
  if (q === undefined || q.length === 0) return true;
  const needle = q.toLowerCase();
  return searchableTexts(record).some((text) => text.toLowerCase().includes(needle));
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
