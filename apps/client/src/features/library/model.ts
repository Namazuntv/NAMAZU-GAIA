import type { Locale, LibraryEntry } from "@namazu/shared";

/** Nombre principal de una ficha: el científico para especies; el nombre localizado en los demás tipos. */
export function displayName(entry: LibraryEntry, locale: Locale): string {
  return entry.kind === "species" ? entry.scientificName : entry.name[locale];
}

/** Hasta tres nombres comunes en el idioma pedido. Vacío si no hay ninguno. */
export function commonNamesFor(entry: LibraryEntry, locale: Locale): string {
  if (entry.kind !== "species") return "";
  return entry.commonNames[locale].slice(0, 3).join(", ");
}
