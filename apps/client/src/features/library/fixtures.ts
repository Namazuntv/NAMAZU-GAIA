import type { LibraryEntry } from "@namazu/shared";

/** Fichas de prueba (no son contenido de producción). */

export const speciesFixture: LibraryEntry = {
  kind: "species",
  id: "s1",
  source: {
    name: "GBIF Backbone Taxonomy",
    url: "https://www.gbif.org/species/2435099",
    license: "CC BY 4.0",
  },
  reviewedAt: "2026-06-01T10:00:00.000Z",
  scientificName: "Lynx rufus",
  commonNames: { es: ["lince rojo", "gato montés", "lince americano", "lince"], en: ["bobcat"] },
  taxonGroup: "Mammalia",
  iucnStatus: null,
  reportedStatuses: ["LC"],
};

export const areaFixture: LibraryEntry = {
  kind: "natural-area",
  id: "a1",
  source: { name: "Fuente de prueba", url: "https://example.org/area", license: "CC BY 4.0" },
  reviewedAt: null,
  name: { es: "Reserva de prueba", en: "Test reserve" },
  description: { es: "Área de prueba.", en: "Test area." },
  protectionCategory: "II",
  countryCode: "MX",
  areaKm2: 1234.5,
};
