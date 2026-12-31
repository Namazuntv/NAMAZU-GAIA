import { z } from "zod";
import type { NewLibraryDraft } from "./library.repository.js";

/** Respuesta de GBIF (api.gbif.org/v1/species/search). Solo se leen los campos que usamos. */
export const gbifSearchSchema = z.object({
  results: z.array(
    z.object({
      key: z.number().int(),
      canonicalName: z.string().optional(),
      scientificName: z.string(),
      rank: z.string(),
      taxonomicStatus: z.string(),
      class: z.string().optional(),
      phylum: z.string().optional(),
      kingdom: z.string().optional(),
      vernacularNames: z
        .array(z.object({ vernacularName: z.string(), language: z.string().optional() }))
        .default([]),
      threatStatuses: z.array(z.string()).default([]),
    }),
  ),
});
export type GbifSearch = z.infer<typeof gbifSearchSchema>;

export const GBIF_SOURCE_NAME = "GBIF Backbone Taxonomy";
export const GBIF_SOURCE_LICENSE = "CC BY 4.0";
/** Identificador del backbone taxonómico de GBIF: evita duplicados entre conjuntos de datos. */
export const GBIF_BACKBONE_DATASET_KEY = "d7dddbf4-2cf0-4f39-9b2a-bb099caae36c";

const MAX_NAMES = 10;

/** Estados que reportan las fuentes, traducidos a los códigos de la UICN. Lo desconocido se conserva tal cual. */
const THREAT_CODES: Record<string, string> = {
  EXTINCT: "EX",
  EXTINCT_IN_THE_WILD: "EW",
  CRITICALLY_ENDANGERED: "CR",
  ENDANGERED: "EN",
  VULNERABLE: "VU",
  NEAR_THREATENED: "NT",
  LEAST_CONCERN: "LC",
  DATA_DEFICIENT: "DD",
  NOT_EVALUATED: "NE",
};

function unique(values: string[]): string[] {
  return [...new Set(values.map((v) => v.trim()).filter((v) => v.length > 0))];
}

type SearchResult = GbifSearch["results"][number];

/**
 * Convierte un resultado de GBIF en un borrador de especie. Devuelve null si no es un nombre
 * científico aceptado a nivel de especie. Los estados de amenaza quedan como "reportados":
 * GBIF agrega evaluaciones de varias fuentes, así que no equivalen a la categoría UICN.
 */
export function mapGbifSpecies(result: SearchResult): NewLibraryDraft | null {
  if (result.rank !== "SPECIES" || result.taxonomicStatus !== "ACCEPTED") return null;

  const scientificName = (result.canonicalName ?? result.scientificName).trim();
  const names = (language: string) =>
    unique(
      result.vernacularNames.filter((v) => v.language === language).map((v) => v.vernacularName),
    ).slice(0, MAX_NAMES);

  const reportedStatuses = unique(
    result.threatStatuses.map((status) => THREAT_CODES[status] ?? status),
  ).slice(0, MAX_NAMES);

  return {
    kind: "species",
    externalId: `gbif:${result.key}`,
    source: {
      name: GBIF_SOURCE_NAME,
      url: `https://www.gbif.org/species/${result.key}`,
      license: GBIF_SOURCE_LICENSE,
    },
    fields: {
      scientificName,
      commonNames: { es: names("spa"), en: names("eng") },
      taxonGroup: result.class ?? result.phylum ?? result.kingdom ?? "Sin clasificar",
      iucnStatus: null,
      reportedStatuses,
    },
  };
}
