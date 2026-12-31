import { describe, expect, it } from "vitest";
import { gbifSearchSchema, mapGbifSpecies } from "./gbif.mapper.js";

const base = {
  key: 116892593,
  scientificName: "Puma concolor",
  canonicalName: "Puma concolor",
  rank: "SPECIES",
  taxonomicStatus: "ACCEPTED",
  class: "Mammalia",
  vernacularNames: [
    { vernacularName: "puma", language: "eng" },
    { vernacularName: "Cougar", language: "eng" },
    { vernacularName: "puma", language: "eng" },
    { vernacularName: "León de montaña", language: "spa" },
    { vernacularName: "Lince", language: "fra" },
    { vernacularName: "  ", language: "spa" },
  ],
  threatStatuses: ["LEAST_CONCERN", "LEAST_CONCERN", "NEAR_THREATENED", "ESTADO_NUEVO"],
};

describe("mapGbifSpecies", () => {
  it("convierte una especie aceptada en borrador sin categoría UICN verificada", () => {
    const draft = mapGbifSpecies(base);
    expect(draft).toEqual({
      kind: "species",
      externalId: "gbif:116892593",
      source: {
        name: "GBIF Backbone Taxonomy",
        url: "https://www.gbif.org/species/116892593",
        license: "CC BY 4.0",
      },
      fields: {
        scientificName: "Puma concolor",
        commonNames: { es: ["León de montaña"], en: ["puma", "Cougar"] },
        taxonGroup: "Mammalia",
        iucnStatus: null,
        reportedStatuses: ["LC", "NT", "ESTADO_NUEVO"],
      },
    });
  });

  it("usa el nombre científico completo cuando no hay nombre canónico", () => {
    const draft = mapGbifSpecies({ ...base, canonicalName: undefined });
    expect(draft?.fields).toMatchObject({ scientificName: "Puma concolor" });
  });

  it("sin clase usa un valor de respaldo legible", () => {
    const draft = mapGbifSpecies({ ...base, class: undefined });
    expect(draft?.fields).toMatchObject({ taxonGroup: "Sin clasificar" });
  });

  it("descarta géneros, nombres no aceptados y sinónimos", () => {
    expect(mapGbifSpecies({ ...base, rank: "GENUS" })).toBeNull();
    expect(mapGbifSpecies({ ...base, taxonomicStatus: "SYNONYM" })).toBeNull();
  });

  it("limita cada lista de nombres a diez", () => {
    const many = Array.from({ length: 15 }, (_, i) => ({
      vernacularName: `nombre ${i}`,
      language: "spa",
    }));
    const draft = mapGbifSpecies({ ...base, vernacularNames: many });
    expect(draft?.fields).toMatchObject({ commonNames: { es: expect.any(Array) } });
    const names = (draft?.fields as { commonNames: { es: string[] } }).commonNames.es;
    expect(names).toHaveLength(10);
  });
});

describe("gbifSearchSchema", () => {
  it("acepta la forma de respuesta de GBIF e ignora campos que no usamos", () => {
    const parsed = gbifSearchSchema.parse({
      offset: 0,
      limit: 1,
      endOfRecords: true,
      results: [{ ...base, datasetKey: "x", numOccurrences: 3 }],
    });
    expect(parsed.results).toHaveLength(1);
  });

  it("rechaza una respuesta sin resultados válidos", () => {
    expect(gbifSearchSchema.safeParse({ results: [{ key: "x" }] }).success).toBe(false);
  });

  it("completa listas ausentes con valores vacíos", () => {
    const parsed = gbifSearchSchema.parse({
      results: [{ key: 1, scientificName: "A b", rank: "SPECIES", taxonomicStatus: "ACCEPTED" }],
    });
    expect(parsed.results[0]).toMatchObject({ vernacularNames: [], threatStatuses: [] });
  });
});
