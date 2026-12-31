import { describe, expect, it } from "vitest";
import type { LibraryRecord } from "./library.repository.js";
import { escapeRegex, matchesSearch, searchPaths, searchableTexts } from "./library.search.js";

const species: LibraryRecord = {
  id: "s1",
  kind: "species",
  status: "publicado",
  externalId: null,
  source: { name: "x", url: "https://example.org", license: "CC BY 4.0" },
  reviewedAt: null,
  fields: {
    scientificName: "Panthera onca",
    commonNames: { es: ["jaguar"], en: ["Jaguar cat"] },
  },
};

const area: LibraryRecord = {
  id: "a1",
  kind: "natural-area",
  status: "publicado",
  externalId: null,
  source: { name: "x", url: "https://example.org", license: "CC BY 4.0" },
  reviewedAt: null,
  fields: { name: { es: "Reserva Sierra", en: "Sierra Reserve" }, countryCode: "MX" },
};

describe("búsqueda de biblioteca", () => {
  it("las rutas de búsqueda coinciden con los textos buscables", () => {
    expect(searchPaths("species")).toEqual([
      "fields.scientificName",
      "fields.commonNames.es",
      "fields.commonNames.en",
    ]);
    expect(searchPaths("natural-area")).toEqual(["fields.name.es", "fields.name.en"]);
    expect(searchableTexts(species)).toEqual(["Panthera onca", "jaguar", "Jaguar cat"]);
    expect(searchableTexts(area)).toEqual(["Reserva Sierra", "Sierra Reserve"]);
  });

  it("busca sin distinguir mayúsculas en nombres científicos y comunes", () => {
    expect(matchesSearch(species, "PANTHERA")).toBe(true);
    expect(matchesSearch(species, "cat")).toBe(true);
    expect(matchesSearch(species, "lince")).toBe(false);
  });

  it("sin texto acepta todo y el país solo filtra fichas que lo tienen", () => {
    expect(matchesSearch(species, undefined)).toBe(true);
    expect(matchesSearch(area, "", "MX")).toBe(true);
    expect(matchesSearch(area, undefined, "ES")).toBe(false);
    expect(matchesSearch(species, undefined, "MX")).toBe(false);
  });

  it("escapa los caracteres especiales de una expresión regular", () => {
    expect(escapeRegex("a.b*(c)")).toBe("a\\.b\\*\\(c\\)");
  });
});
