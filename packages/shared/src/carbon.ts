import { z } from "zod";
import { countryCodeSchema } from "./auth.js";

export const CARBON_CATEGORIES = ["transport", "energy", "food", "waste"] as const;
export const carbonCategorySchema = z.enum(CARBON_CATEGORIES);
export type CarbonCategory = z.infer<typeof carbonCategorySchema>;

/** Límite por campo y por mes. Evita valores absurdos sin frenar a un uso real. */
const LIMIT_KM = 100_000;
const LIMIT_KWH = 100_000;
const LIMIT_KG = 5_000;

/**
 * Cada campo de la calculadora. `factorId` enlaza con el factor de emisión del JSON generado
 * (apps/server/src/modules/carbon/data/emission-factors.seed.json).
 */
export const CARBON_LINES = [
  {
    key: "carPetrolKm",
    category: "transport",
    factorId: "transport.car-petrol",
    unit: "km",
    max: LIMIT_KM,
  },
  {
    key: "carDieselKm",
    category: "transport",
    factorId: "transport.car-diesel",
    unit: "km",
    max: LIMIT_KM,
  },
  {
    key: "carHybridKm",
    category: "transport",
    factorId: "transport.car-hybrid",
    unit: "km",
    max: LIMIT_KM,
  },
  { key: "busKm", category: "transport", factorId: "transport.bus", unit: "km", max: LIMIT_KM },
  { key: "trainKm", category: "transport", factorId: "transport.train", unit: "km", max: LIMIT_KM },
  {
    key: "flightShortKm",
    category: "transport",
    factorId: "transport.flight-short",
    unit: "km",
    max: LIMIT_KM,
  },
  {
    key: "flightLongKm",
    category: "transport",
    factorId: "transport.flight-long",
    unit: "km",
    max: LIMIT_KM,
  },
  {
    key: "electricityKwh",
    category: "energy",
    factorId: "energy.electricity",
    unit: "kWh",
    max: LIMIT_KWH,
  },
  {
    key: "naturalGasKwh",
    category: "energy",
    factorId: "energy.natural-gas",
    unit: "kWh",
    max: LIMIT_KWH,
  },
  { key: "beefKg", category: "food", factorId: "food.beef", unit: "kg", max: LIMIT_KG },
  { key: "porkKg", category: "food", factorId: "food.pork", unit: "kg", max: LIMIT_KG },
  { key: "poultryKg", category: "food", factorId: "food.poultry", unit: "kg", max: LIMIT_KG },
  { key: "lambKg", category: "food", factorId: "food.lamb", unit: "kg", max: LIMIT_KG },
  {
    key: "farmedFishKg",
    category: "food",
    factorId: "food.farmed-fish",
    unit: "kg",
    max: LIMIT_KG,
  },
  { key: "cheeseKg", category: "food", factorId: "food.cheese", unit: "kg", max: LIMIT_KG },
  { key: "milkKg", category: "food", factorId: "food.milk", unit: "kg", max: LIMIT_KG },
  { key: "eggsKg", category: "food", factorId: "food.eggs", unit: "kg", max: LIMIT_KG },
  { key: "riceKg", category: "food", factorId: "food.rice", unit: "kg", max: LIMIT_KG },
  { key: "wheatKg", category: "food", factorId: "food.wheat", unit: "kg", max: LIMIT_KG },
  { key: "tofuKg", category: "food", factorId: "food.tofu", unit: "kg", max: LIMIT_KG },
  { key: "tomatoesKg", category: "food", factorId: "food.tomatoes", unit: "kg", max: LIMIT_KG },
  { key: "potatoesKg", category: "food", factorId: "food.potatoes", unit: "kg", max: LIMIT_KG },
  { key: "vegetablesKg", category: "food", factorId: "food.vegetables", unit: "kg", max: LIMIT_KG },
  { key: "applesKg", category: "food", factorId: "food.apples", unit: "kg", max: LIMIT_KG },
  { key: "bananasKg", category: "food", factorId: "food.bananas", unit: "kg", max: LIMIT_KG },
  { key: "landfillKg", category: "waste", factorId: "waste.landfill", unit: "kg", max: LIMIT_KG },
  {
    key: "recyclingPaperKg",
    category: "waste",
    factorId: "waste.recycling-paper",
    unit: "kg",
    max: LIMIT_KG,
  },
  { key: "compostKg", category: "waste", factorId: "waste.compost", unit: "kg", max: LIMIT_KG },
] as const;

export type CarbonLineKey = (typeof CARBON_LINES)[number]["key"];

const amountShape = Object.fromEntries(
  CARBON_LINES.map((line) => [line.key, z.number().min(0).max(line.max).optional()]),
) as { [K in CarbonLineKey]: z.ZodOptional<z.ZodNumber> };

/** Entrada de la calculadora: cantidades mensuales. Todas son opcionales. */
export const carbonInputSchema = z
  .object({
    country: countryCodeSchema.nullable().optional(),
    period: z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Periodo en formato AAAA-MM")
      .optional(),
    ...amountShape,
  })
  .strict();

export type CarbonInput = z.infer<typeof carbonInputSchema>;

export const carbonLineResultSchema = z.object({
  key: z.string(),
  category: carbonCategorySchema,
  factorId: z.string(),
  quantity: z.number(),
  unit: z.string(),
  factorValue: z.number(),
  kgCo2e: z.number(),
  factorCountry: z.string(),
  usedFallback: z.boolean(),
  sourceName: z.string(),
  sourceYear: z.string(),
  licenseStatus: z.enum(["verificada", "pendiente"]),
});

export type CarbonLineResult = z.infer<typeof carbonLineResultSchema>;

const categoryTotalsSchema = z.object({
  transport: z.number(),
  energy: z.number(),
  food: z.number(),
  waste: z.number(),
});

export const carbonResultSchema = z.object({
  countryCode: z.string().nullable(),
  totalKgCo2e: z.number(),
  byCategory: categoryTotalsSchema,
  lines: z.array(carbonLineResultSchema),
  /** true si algún factor que depende del país usó el promedio global. */
  usedGlobalFactors: z.boolean(),
});

export type CarbonResult = z.infer<typeof carbonResultSchema>;

export const carbonEntrySchema = z.object({
  id: z.string(),
  period: z.string(),
  createdAt: z.string().datetime(),
  countryCode: z.string().nullable(),
  totalKgCo2e: z.number(),
  byCategory: categoryTotalsSchema,
  lines: z.array(carbonLineResultSchema),
});

export type CarbonEntry = z.infer<typeof carbonEntrySchema>;

const localizedText = z.object({ es: z.string(), en: z.string() });

export const carbonCatalogSchema = z.object({
  countries: z.array(z.object({ code: countryCodeSchema, name: localizedText })),
  fields: z.array(
    z.object({
      key: z.string(),
      category: carbonCategorySchema,
      unit: z.string(),
      max: z.number(),
      label: localizedText,
      factorId: z.string(),
    }),
  ),
  sources: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      url: z.string(),
      year: z.string(),
      license: z.string(),
      licenseStatus: z.enum(["verificada", "pendiente"]),
      attribution: z.string(),
    }),
  ),
});

export type CarbonCatalog = z.infer<typeof carbonCatalogSchema>;
