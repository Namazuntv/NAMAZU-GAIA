import { describe, expect, it } from "vitest";
import { carbonInputSchema, type CarbonInput } from "@namazu/shared";
import { calculateFootprint } from "./calculator.js";
import { FactorCatalog } from "./catalog.js";
import { loadSeed, toFactorRecords } from "./seed.js";

const seed = loadSeed();
const catalog = new FactorCatalog(toFactorRecords(seed), seed);

describe("calculateFootprint", () => {
  it("sin datos devuelve total cero y ninguna línea", () => {
    const result = calculateFootprint({}, catalog, null);
    expect(result.totalKgCo2e).toBe(0);
    expect(result.lines).toHaveLength(0);
    expect(result.usedGlobalFactors).toBe(false);
  });

  it("multiplica cantidad por factor y suma por categoría", () => {
    const input: CarbonInput = { carPetrolKm: 100, landfillKg: 10 };
    const result = calculateFootprint(input, catalog, null);
    expect(result.byCategory.transport).toBeCloseTo(16.152, 2);
    expect(result.byCategory.waste).toBeCloseTo(4.973, 2);
    expect(result.totalKgCo2e).toBeCloseTo(21.12, 2);
    expect(result.lines.find((l) => l.key === "carPetrolKm")?.kgCo2e).toBeCloseTo(16.152, 3);
  });

  it("usa el factor eléctrico del país cuando existe", () => {
    const result = calculateFootprint({ electricityKwh: 200 }, catalog, "ES");
    const line = result.lines[0];
    expect(line?.factorCountry).toBe("ES");
    expect(line?.usedFallback).toBe(false);
    expect(result.usedGlobalFactors).toBe(false);
    expect(line?.kgCo2e).toBeCloseTo(200 * 0.154064, 2);
  });

  it("usa el promedio global cuando el país no tiene dato y lo indica", () => {
    const result = calculateFootprint({ electricityKwh: 100 }, catalog, "XX");
    const line = result.lines[0];
    expect(line?.factorCountry).toBe("GLOBAL");
    expect(line?.usedFallback).toBe(true);
    expect(result.usedGlobalFactors).toBe(true);
  });

  it("sin país, la electricidad usa el global y lo marca", () => {
    const result = calculateFootprint({ electricityKwh: 100 }, catalog, null);
    expect(result.lines[0]?.usedFallback).toBe(true);
  });

  it("los factores que no dependen del país no se marcan como respaldo", () => {
    const result = calculateFootprint({ beefKg: 1, busKm: 10 }, catalog, "MX");
    expect(result.lines.every((l) => l.usedFallback === false)).toBe(true);
    expect(result.usedGlobalFactors).toBe(false);
  });

  it("indica la licencia de cada fuente en la línea", () => {
    const result = calculateFootprint({ beefKg: 1, carPetrolKm: 1 }, catalog, null);
    expect(result.lines.find((l) => l.key === "beefKg")?.licenseStatus).toBe("pendiente");
    expect(result.lines.find((l) => l.key === "carPetrolKm")?.licenseStatus).toBe("verificada");
  });

  it("la suma de categorías coincide con el total", () => {
    const result = calculateFootprint(
      { carPetrolKm: 300, electricityKwh: 400, beefKg: 2, compostKg: 5 },
      catalog,
      "MX",
    );
    const sum = Object.values(result.byCategory).reduce((a, b) => a + b, 0);
    expect(result.totalKgCo2e).toBeCloseTo(sum, 2);
  });
});

describe("carbonInputSchema", () => {
  it("acepta un mes vacío", () => {
    expect(carbonInputSchema.safeParse({}).success).toBe(true);
  });

  it("rechaza cantidades negativas o fuera de límite", () => {
    expect(carbonInputSchema.safeParse({ carPetrolKm: -1 }).success).toBe(false);
    expect(carbonInputSchema.safeParse({ carPetrolKm: 1_000_000 }).success).toBe(false);
  });

  it("rechaza campos desconocidos, como un total enviado por el cliente", () => {
    expect(carbonInputSchema.safeParse({ totalKgCo2e: 0 }).success).toBe(false);
  });

  it("rechaza un periodo mal formado", () => {
    expect(carbonInputSchema.safeParse({ period: "2026-13" }).success).toBe(false);
    expect(carbonInputSchema.safeParse({ period: "2026-05" }).success).toBe(true);
  });
});
