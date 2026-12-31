import type { CarbonCatalog } from "@namazu/shared";
import { CARBON_LINES } from "@namazu/shared";
import type { SeedData } from "./seed.js";
import type { FactorRecord } from "./seed.js";

export interface ResolvedFactor {
  record: FactorRecord;
  /** true si el factor depende del país y se usó el promedio global. */
  usedFallback: boolean;
}

/** Índice de factores por identificador. Búsqueda O(1) por país con respaldo GLOBAL. */
export class FactorCatalog {
  private readonly byId = new Map<
    string,
    { global?: FactorRecord; byCountry: Map<string, FactorRecord> }
  >();

  constructor(
    records: FactorRecord[],
    private readonly seed: SeedData,
  ) {
    for (const record of records) {
      const entry = this.byId.get(record.id) ?? { byCountry: new Map<string, FactorRecord>() };
      if (record.country === "GLOBAL") {
        entry.global = record;
      } else {
        entry.byCountry.set(record.country, record);
      }
      this.byId.set(record.id, entry);
    }
    for (const [id, entry] of this.byId) {
      if (!entry.global) throw new Error(`Falta el factor GLOBAL de ${id}`);
    }
  }

  /** Resuelve el factor para un país. Si no existe dato específico, usa GLOBAL y lo indica. */
  resolve(factorId: string, countryCode: string | null): ResolvedFactor {
    const entry = this.byId.get(factorId);
    if (!entry) throw new Error(`Factor desconocido: ${factorId}`);
    const specific = countryCode ? entry.byCountry.get(countryCode) : undefined;
    if (specific) return { record: specific, usedFallback: false };
    const countryDependent = entry.byCountry.size > 0;
    if (!entry.global) throw new Error(`Sin factor GLOBAL para ${factorId}`);
    return { record: entry.global, usedFallback: countryDependent };
  }

  get sources() {
    return this.seed.sources;
  }

  toCatalog(): CarbonCatalog {
    const labels = new Map<string, { es: string; en: string }>();
    for (const [id, entry] of this.byId) {
      if (entry.global) labels.set(id, { es: entry.global.labelEs, en: entry.global.labelEn });
    }
    return {
      countries: this.seed.countries.map((c) => ({ code: c.code, name: c.name })),
      fields: CARBON_LINES.map((line) => ({
        key: line.key,
        category: line.category,
        unit: line.unit,
        max: line.max,
        label: labels.get(line.factorId) ?? { es: line.key, en: line.key },
        factorId: line.factorId,
      })),
      sources: this.seed.sources,
    };
  }
}
