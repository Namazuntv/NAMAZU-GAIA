import { z } from "zod";
import seedJson from "./data/emission-factors.seed.json" with { type: "json" };
import type { CarbonCategory } from "@namazu/shared";

const sourceSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  year: z.string(),
  license: z.string(),
  licenseStatus: z.enum(["verificada", "pendiente"]),
  attribution: z.string(),
});

const countrySchema = z.object({
  code: z.string().regex(/^[A-Z]{2}$/),
  name: z.object({ es: z.string(), en: z.string() }),
  electricityYear: z.string(),
});

const factorSchema = z.object({
  id: z.string(),
  category: z.enum(["transport", "energy", "food", "waste"]),
  country: z.string(),
  value: z.number().nonnegative(),
  unit: z.string(),
  label: z.object({ es: z.string(), en: z.string() }),
  sourceId: z.string(),
  sourceYear: z.string(),
});

const seedSchema = z.object({
  generatedAt: z.string(),
  sources: z.array(sourceSchema),
  countries: z.array(countrySchema),
  factors: z.array(factorSchema),
});

export type SeedData = z.infer<typeof seedSchema>;
export type SeedFactor = z.infer<typeof factorSchema>;

/** Carga y valida el JSON generado por scripts/build-factors.ts. Falla al arrancar si está corrupto. */
export function loadSeed(): SeedData {
  const seed = seedSchema.parse(seedJson);
  const sourceIds = new Set(seed.sources.map((s) => s.id));
  for (const factor of seed.factors) {
    if (!sourceIds.has(factor.sourceId)) {
      throw new Error(`Factor ${factor.id} referencia una fuente desconocida: ${factor.sourceId}`);
    }
  }
  return seed;
}

/** Forma interna que guardan los repositorios. Una fila por factor, país y año de fuente. */
export interface FactorRecord {
  id: string;
  category: CarbonCategory;
  country: string;
  value: number;
  unit: string;
  labelEs: string;
  labelEn: string;
  sourceId: string;
  sourceYear: string;
}

export function toFactorRecords(seed: SeedData): FactorRecord[] {
  return seed.factors.map((f) => ({
    id: f.id,
    category: f.category,
    country: f.country,
    value: f.value,
    unit: f.unit,
    labelEs: f.label.es,
    labelEn: f.label.en,
    sourceId: f.sourceId,
    sourceYear: f.sourceYear,
  }));
}
