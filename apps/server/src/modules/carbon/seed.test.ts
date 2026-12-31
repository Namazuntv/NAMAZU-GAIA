import { describe, expect, it } from "vitest";
import { loadSeed, toFactorRecords } from "./seed.js";

describe("datos de factores de emisión", () => {
  const seed = loadSeed();
  const records = toFactorRecords(seed);

  it("cada identificador tiene factor GLOBAL de respaldo", () => {
    const ids = new Set(records.map((r) => r.id));
    for (const id of ids) {
      expect(
        records.some((r) => r.id === id && r.country === "GLOBAL"),
        id,
      ).toBe(true);
    }
  });

  it("todas las fuentes referenciadas existen y declaran su licencia", () => {
    const sourceIds = new Set(seed.sources.map((s) => s.id));
    for (const record of records) expect(sourceIds.has(record.sourceId)).toBe(true);
    for (const source of seed.sources) expect(source.license.length).toBeGreaterThan(0);
  });

  it("la alimentación queda marcada con licencia pendiente, como exige la ADR 0003", () => {
    const food = seed.sources.find((s) => s.id === "poore-nemecek-owid");
    expect(food?.licenseStatus).toBe("pendiente");
  });

  it("los valores coinciden con las filas de origen (DESNZ 2026, Ember 2025)", () => {
    const value = (id: string, country = "GLOBAL") =>
      records.find((r) => r.id === id && r.country === country)?.value;
    expect(value("transport.car-petrol")).toBeCloseTo(0.16152, 5);
    expect(value("waste.landfill")).toBeCloseTo(0.49729, 5);
    expect(value("energy.electricity")).toBeCloseTo(0.458957, 6);
  });

  it("incluye países con electricidad y códigos ISO válidos", () => {
    expect(seed.countries.length).toBeGreaterThan(150);
    expect(seed.countries.some((c) => c.code === "MX")).toBe(true);
    for (const c of seed.countries) expect(c.code).toMatch(/^[A-Z]{2}$/);
  });
});
