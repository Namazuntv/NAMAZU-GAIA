import type { CarbonCatalog, CarbonEntry, CarbonResult } from "@namazu/shared";

/** Datos de prueba compartidos por las pruebas de carbono (no son lógica de producción). */

export const catalogFixture: CarbonCatalog = {
  countries: [
    { code: "MX", name: { es: "México", en: "Mexico" } },
    { code: "ES", name: { es: "España", en: "Spain" } },
  ],
  fields: [
    {
      key: "carPetrolKm",
      category: "transport",
      unit: "km",
      max: 100000,
      label: { es: "Gasolina", en: "Petrol car" },
      factorId: "transport.car-petrol",
    },
    {
      key: "electricityKwh",
      category: "energy",
      unit: "kWh",
      max: 100000,
      label: { es: "Electricidad", en: "Electricity" },
      factorId: "energy.electricity",
    },
    {
      key: "beefKg",
      category: "food",
      unit: "kg",
      max: 5000,
      label: { es: "Carne de res", en: "Beef" },
      factorId: "food.beef",
    },
    {
      key: "landfillKg",
      category: "waste",
      unit: "kg",
      max: 5000,
      label: { es: "Residuos a relleno", en: "Landfill waste" },
      factorId: "waste.landfill",
    },
  ],
  sources: [
    {
      id: "desnz-2026",
      name: "DESNZ",
      url: "https://example.org/desnz",
      year: "2026",
      license: "OGL v3.0",
      licenseStatus: "verificada",
      attribution: "Contains public sector information licensed under OGL v3.0.",
    },
    {
      id: "poore-nemecek-owid",
      name: "Poore & Nemecek",
      url: "https://example.org/owid",
      year: "2018",
      license: "Pendiente de verificar",
      licenseStatus: "pendiente",
      attribution: "Our World in Data",
    },
  ],
};

export function resultFixture(overrides: Partial<CarbonResult> = {}): CarbonResult {
  return {
    countryCode: null,
    totalKgCo2e: 16.5,
    byCategory: { transport: 16.5, energy: 0, food: 0, waste: 0 },
    lines: [
      {
        key: "carPetrolKm",
        category: "transport",
        factorId: "transport.car-petrol",
        quantity: 100,
        unit: "km",
        factorValue: 0.165,
        kgCo2e: 16.5,
        factorCountry: "GLOBAL",
        usedFallback: false,
        sourceName: "DESNZ",
        sourceYear: "2026",
        licenseStatus: "verificada",
      },
    ],
    usedGlobalFactors: false,
    ...overrides,
  };
}

export function entryFixture(overrides: Partial<CarbonEntry> = {}): CarbonEntry {
  return {
    id: "e1",
    period: "2026-05",
    createdAt: "2026-05-20T12:00:00.000Z",
    countryCode: null,
    totalKgCo2e: 10,
    byCategory: { transport: 10, energy: 0, food: 0, waste: 0 },
    lines: [],
    ...overrides,
  };
}
