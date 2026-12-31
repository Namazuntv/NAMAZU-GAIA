import { describe, expect, it } from "vitest";
import { libraryEntrySchema, libraryListQuerySchema, libraryFieldSchemas } from "./library.js";

const source = {
  name: "GBIF Backbone Taxonomy",
  url: "https://www.gbif.org/species/116892593",
  license: "CC BY 4.0",
};

const species = {
  kind: "species",
  id: "abc",
  source,
  reviewedAt: "2026-06-01T10:00:00.000Z",
  scientificName: "Puma concolor",
  commonNames: { es: ["puma"], en: ["cougar"] },
  taxonGroup: "Mammalia",
  iucnStatus: "LC",
  reportedStatuses: ["NT", "VU"],
};

describe("libraryEntrySchema", () => {
  it("acepta una especie revisada", () => {
    expect(libraryEntrySchema.safeParse(species).success).toBe(true);
  });

  it("acepta un borrador sin fecha de revisión y sin categoría UICN", () => {
    const draft = { ...species, reviewedAt: null, iucnStatus: null };
    expect(libraryEntrySchema.safeParse(draft).success).toBe(true);
  });

  it("rechaza una categoría UICN que no existe", () => {
    expect(libraryEntrySchema.safeParse({ ...species, iucnStatus: "XX" }).success).toBe(false);
  });

  it("rechaza una fuente sin URL válida", () => {
    const bad = { ...species, source: { ...source, url: "no-es-url" } };
    expect(libraryEntrySchema.safeParse(bad).success).toBe(false);
  });

  it("exige el texto en español e inglés para ecosistemas", () => {
    const ecosystem = {
      kind: "ecosystem",
      id: "e1",
      source,
      reviewedAt: null,
      name: { es: "Manglar" },
      description: { es: "Bosque costero", en: "Coastal forest" },
      region: "Golfo de México",
      threats: null,
    };
    expect(libraryEntrySchema.safeParse(ecosystem).success).toBe(false);
  });

  it("valida el país de las áreas naturales", () => {
    const area = {
      kind: "natural-area",
      id: "a1",
      source,
      reviewedAt: null,
      name: { es: "Reserva", en: "Reserve" },
      description: { es: "Área protegida", en: "Protected area" },
      protectionCategory: "II",
      countryCode: "mx",
      areaKm2: 12.5,
    };
    expect(libraryEntrySchema.safeParse(area).success).toBe(false);
    expect(libraryEntrySchema.safeParse({ ...area, countryCode: "MX" }).success).toBe(true);
  });

  it("cada tipo tiene su esquema de campos", () => {
    expect(Object.keys(libraryFieldSchemas)).toEqual(["species", "ecosystem", "natural-area"]);
  });
});

describe("libraryListQuerySchema", () => {
  it("aplica valores por defecto y convierte números de la URL", () => {
    const parsed = libraryListQuerySchema.parse({ offset: "10" });
    expect(parsed).toEqual({ kind: "species", offset: 10, limit: 24 });
  });

  it("rechaza tipos desconocidos y límites excesivos", () => {
    expect(libraryListQuerySchema.safeParse({ kind: "planta" }).success).toBe(false);
    expect(libraryListQuerySchema.safeParse({ limit: "500" }).success).toBe(false);
  });
});
