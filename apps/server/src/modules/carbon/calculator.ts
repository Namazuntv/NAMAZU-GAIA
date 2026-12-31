import {
  CARBON_LINES,
  type CarbonInput,
  type CarbonLineResult,
  type CarbonResult,
  type CarbonCategory,
} from "@namazu/shared";
import type { FactorCatalog } from "./catalog.js";

/** Redondeo a 3 decimales por línea y 2 en el total. Evita ruido de punto flotante en la interfaz. */
const round = (value: number, decimals: number): number => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

/**
 * Cálculo puro: cantidades mensuales × factor de emisión (kg CO₂e por unidad).
 * No depende de Express ni de la base de datos: se prueba directamente.
 */
export function calculateFootprint(
  input: CarbonInput,
  catalog: FactorCatalog,
  countryCode: string | null,
): CarbonResult {
  const lines: CarbonLineResult[] = [];
  const byCategory: Record<CarbonCategory, number> = { transport: 0, energy: 0, food: 0, waste: 0 };

  for (const line of CARBON_LINES) {
    const quantity = input[line.key] ?? 0;
    if (quantity <= 0) continue;

    const { record, usedFallback } = catalog.resolve(line.factorId, countryCode);
    const source = catalog.sources.find((s) => s.id === record.sourceId);
    const kgCo2e = quantity * record.value;

    lines.push({
      key: line.key,
      category: line.category,
      factorId: record.id,
      quantity,
      unit: record.unit,
      factorValue: record.value,
      kgCo2e: round(kgCo2e, 3),
      factorCountry: record.country,
      usedFallback,
      sourceName: source?.name ?? record.sourceId,
      sourceYear: record.sourceYear,
      licenseStatus: source?.licenseStatus ?? "pendiente",
    });
    byCategory[line.category] += kgCo2e;
  }

  const categoryTotals = {
    transport: round(byCategory.transport, 2),
    energy: round(byCategory.energy, 2),
    food: round(byCategory.food, 2),
    waste: round(byCategory.waste, 2),
  };
  const total = round(
    categoryTotals.transport + categoryTotals.energy + categoryTotals.food + categoryTotals.waste,
    2,
  );

  return {
    countryCode,
    totalKgCo2e: total,
    byCategory: categoryTotals,
    lines,
    usedGlobalFactors: lines.some((l) => l.usedFallback),
  };
}
