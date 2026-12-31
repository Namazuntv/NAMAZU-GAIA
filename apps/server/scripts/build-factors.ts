/**
 * Genera apps/server/src/modules/carbon/data/emission-factors.seed.json a partir de las fuentes oficiales.
 *
 * Uso: pnpm --filter @namazu/server factors:build
 *
 * Fuentes (ver docs/factores/README.md y ADR 0003):
 *  - DESNZ (Reino Unido), GHG Conversion Factors 2026, formato plano. OGL v3.0.
 *  - Ember, Yearly Electricity Data (generación y intensidad por país). CC BY 4.0.
 *  - Poore & Nemecek (2018) vía Our World in Data, alimentación. Licencia pendiente de verificar.
 *
 * Este script solo se ejecuta en local. No forma parte del servidor en producción.
 */
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "csv-parse/sync";
import * as XLSX from "xlsx";
import countries from "i18n-iso-countries";

const require = createRequire(import.meta.url);
type LocaleInput = Parameters<typeof countries.registerLocale>[0];
countries.registerLocale(require("i18n-iso-countries/langs/en.json") as LocaleInput);
countries.registerLocale(require("i18n-iso-countries/langs/es.json") as LocaleInput);

const HERE = dirname(fileURLToPath(import.meta.url));
const OUTPUT = join(HERE, "..", "src", "modules", "carbon", "data", "emission-factors.seed.json");
const CACHE = join(tmpdir(), "namazu-gaia-factors");

const DESNZ_URL =
  "https://assets.publishing.service.gov.uk/media/6a6c9748862aaf18d9c62ac9/ghg-conversion-factors-2026-flat-format-revised.xlsx";
const DESNZ_PAGE =
  "https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026";
const EMBER_URL =
  "https://files.ember-energy.org/public-downloads/generation/outputs/release_generation_yearly_global.csv";
const EMBER_PAGE = "https://ember-energy.org/data/electricity-data-explorer/";
const OWID_URL = "https://ourworldindata.org/grapher/food-footprints.csv";
const OWID_PAGE = "https://ourworldindata.org/grapher/food-footprints";

type LicenseStatus = "verificada" | "pendiente";

interface SourceRecord {
  id: string;
  name: string;
  url: string;
  year: string;
  license: string;
  licenseStatus: LicenseStatus;
  attribution: string;
}

interface FactorRecord {
  id: string;
  category: "transport" | "energy" | "food" | "waste";
  country: string;
  value: number;
  unit: string;
  label: { es: string; en: string };
  sourceId: string;
  sourceYear: string;
}

async function download(url: string, fileName: string): Promise<Buffer> {
  await mkdir(CACHE, { recursive: true });
  const response = await fetch(url);
  if (!response.ok) throw new Error(`No se pudo descargar ${url} (${response.status})`);
  const data = Buffer.from(await response.arrayBuffer());
  await writeFile(join(CACHE, fileName), data);
  return data;
}

// ---------------------------------------------------------------------------
// DESNZ (transporte y residuos)
// ---------------------------------------------------------------------------

interface DesnzRow {
  l1: string;
  l2: string;
  l3: string;
  l4: string;
  columnText: string;
  uom: string;
  ghg: string;
  value: number;
}

function readDesnz(buffer: Buffer): DesnzRow[] {
  const wb = XLSX.read(buffer, { type: "buffer" });
  const sheet = wb.Sheets["Factors by Category"];
  if (!sheet) throw new Error("Hoja 'Factors by Category' no encontrada en DESNZ");
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "" });
  return rows
    .filter((r) => typeof r[0] === "string" && /^\d/.test(r[0]))
    .map((r) => ({
      l1: String(r[2]),
      l2: String(r[3]),
      l3: String(r[4]),
      l4: String(r[5]),
      columnText: String(r[6]),
      uom: String(r[7]),
      ghg: String(r[8]),
      value: Number(r[9]),
    }))
    .filter((r) => r.ghg === "kg CO2e" && Number.isFinite(r.value));
}

interface DesnzSpec {
  id: string;
  category: "transport" | "waste";
  es: string;
  en: string;
  unit: string;
  /** Divide el valor de DESNZ (kg CO2e por unidad de la fila) para expresarlo por unidad de entrada. */
  divisor: number;
  match: (r: DesnzRow) => boolean;
}

const DESNZ_SPECS: DesnzSpec[] = [
  {
    id: "transport.car-petrol",
    category: "transport",
    es: "Auto de gasolina (tamaño medio)",
    en: "Petrol car (average size)",
    unit: "km",
    divisor: 1,
    match: (r) =>
      r.l1 === "Business travel- land" &&
      r.l3 === "Average car" &&
      r.columnText === "Petrol" &&
      r.uom === "km",
  },
  {
    id: "transport.car-diesel",
    category: "transport",
    es: "Auto diésel (tamaño medio)",
    en: "Diesel car (average size)",
    unit: "km",
    divisor: 1,
    match: (r) =>
      r.l1 === "Business travel- land" &&
      r.l3 === "Average car" &&
      r.columnText === "Diesel" &&
      r.uom === "km",
  },
  {
    id: "transport.car-hybrid",
    category: "transport",
    es: "Auto híbrido (tamaño medio)",
    en: "Hybrid car (average size)",
    unit: "km",
    divisor: 1,
    match: (r) =>
      r.l1 === "Business travel- land" &&
      r.l3 === "Average car" &&
      r.columnText === "Hybrid" &&
      r.uom === "km",
  },
  {
    id: "transport.bus",
    category: "transport",
    es: "Autobús urbano",
    en: "Local bus",
    unit: "km",
    divisor: 1,
    match: (r) =>
      r.l1 === "Business travel- land" && r.l3 === "Average local bus" && r.uom === "passenger.km",
  },
  {
    id: "transport.train",
    category: "transport",
    es: "Tren nacional",
    en: "National rail",
    unit: "km",
    divisor: 1,
    match: (r) =>
      r.l1 === "Business travel- land" && r.l3 === "National rail" && r.uom === "passenger.km",
  },
  {
    id: "transport.flight-short",
    category: "transport",
    es: "Vuelo de corta distancia (clase turista)",
    en: "Short-haul flight (economy)",
    unit: "km",
    divisor: 1,
    match: (r) =>
      r.l1 === "Business travel- air" &&
      r.l3 === "Short-haul, to/from UK" &&
      r.l4 === "Economy class" &&
      r.columnText === "Without RF" &&
      r.uom === "passenger.km",
  },
  {
    id: "transport.flight-long",
    category: "transport",
    es: "Vuelo de larga distancia (clase turista)",
    en: "Long-haul flight (economy)",
    unit: "km",
    divisor: 1,
    match: (r) =>
      r.l1 === "Business travel- air" &&
      r.l3 === "Long-haul, to/from UK" &&
      r.l4 === "Economy class" &&
      r.columnText === "Without RF" &&
      r.uom === "passenger.km",
  },
  {
    id: "waste.landfill",
    category: "waste",
    es: "Residuos al relleno sanitario (mezclados)",
    en: "Mixed waste to landfill",
    unit: "kg",
    divisor: 1000,
    match: (r) =>
      r.l1 === "Waste disposal" &&
      r.l2 === "Refuse" &&
      r.l3 === "Household residual waste" &&
      r.columnText === "Landfill" &&
      r.uom === "tonnes",
  },
  {
    id: "waste.recycling-paper",
    category: "waste",
    es: "Papel y cartón para reciclar",
    en: "Paper and board for recycling",
    unit: "kg",
    divisor: 1000,
    match: (r) =>
      r.l1 === "Waste disposal" &&
      r.l2 === "Paper" &&
      r.l3 === "Paper and board: mixed" &&
      r.columnText === "Closed-loop" &&
      r.uom === "tonnes",
  },
  {
    id: "waste.compost",
    category: "waste",
    es: "Residuos orgánicos a compostaje",
    en: "Organic waste to composting",
    unit: "kg",
    divisor: 1000,
    match: (r) =>
      r.l1 === "Waste disposal" &&
      r.l2 === "Refuse" &&
      r.l3 === "Organic: mixed food and garden waste" &&
      r.columnText === "Composting" &&
      r.uom === "tonnes",
  },
];

const DESNZ_GAS_SPEC = {
  id: "energy.natural-gas",
  es: "Gas natural (calefacción y cocina)",
  en: "Natural gas (heating and cooking)",
  unit: "kWh",
};

function buildDesnzFactors(rows: DesnzRow[]): FactorRecord[] {
  const factors: FactorRecord[] = [];
  for (const spec of DESNZ_SPECS) {
    const matches = rows.filter(spec.match);
    if (matches.length !== 1) {
      throw new Error(`Se esperaba una fila para ${spec.id} y se encontraron ${matches.length}`);
    }
    const row = matches[0];
    if (!row) throw new Error(`Fila inexistente para ${spec.id}`);
    factors.push({
      id: spec.id,
      category: spec.category,
      country: "GLOBAL",
      value: round(row.value / spec.divisor, 6),
      unit: spec.unit,
      label: { es: spec.es, en: spec.en },
      sourceId: "desnz-2026",
      sourceYear: "2026",
    });
  }

  const gas = rows.filter(
    (r) =>
      r.l1 === "Fuels" &&
      r.l2 === "Gaseous fuels" &&
      r.l3 === "Natural gas" &&
      r.uom === "kWh (Gross CV)",
  );
  if (gas.length !== 1 || !gas[0]) throw new Error("Fila de gas natural no encontrada en DESNZ");
  factors.push({
    id: DESNZ_GAS_SPEC.id,
    category: "energy",
    country: "GLOBAL",
    value: round(gas[0].value, 6),
    unit: DESNZ_GAS_SPEC.unit,
    label: { es: DESNZ_GAS_SPEC.es, en: DESNZ_GAS_SPEC.en },
    sourceId: "desnz-2026",
    sourceYear: "2026",
  });
  return factors;
}

// ---------------------------------------------------------------------------
// Ember (electricidad por país)
// ---------------------------------------------------------------------------

interface EmberRecord {
  area: string;
  iso3: string;
  year: number;
  areaType: string;
  source: string;
  intensity: number;
}

function readEmber(buffer: Buffer): EmberRecord[] {
  const rows = parse(buffer, { columns: true, skip_empty_lines: true }) as Record<string, string>[];
  const out: EmberRecord[] = [];
  for (const row of rows) {
    if (row["Electricity source"] !== "Total generation") continue;
    const intensity = Number(row["Emissions intensity (gCO2e/kWh)"]);
    if (row["Emissions intensity (gCO2e/kWh)"] === "" || !Number.isFinite(intensity)) continue;
    out.push({
      area: row.Area ?? "",
      iso3: row["ISO 3 code"] ?? "",
      year: Number(row.Year),
      areaType: row["Area type"] ?? "",
      source: row["Electricity source"] ?? "",
      intensity,
    });
  }
  return out;
}

/** Última intensidad disponible por área. Ember publica gCO2e/kWh; se convierte a kg CO2e/kWh. */
function latestPerArea(records: EmberRecord[]): Map<string, EmberRecord> {
  const latest = new Map<string, EmberRecord>();
  for (const rec of records) {
    const key = rec.areaType === "Region" && rec.area === "World" ? "WORLD" : rec.iso3;
    if (!key) continue;
    const current = latest.get(key);
    if (!current || rec.year > current.year) latest.set(key, rec);
  }
  return latest;
}

function buildEnergyFactors(records: EmberRecord[]): {
  factors: FactorRecord[];
  countries: CountryRecord[];
} {
  const latest = latestPerArea(records);
  const factors: FactorRecord[] = [];
  const countriesOut: CountryRecord[] = [];

  const world = latest.get("WORLD");
  if (!world) throw new Error("No se encontró la fila mundial en Ember");
  factors.push({
    id: "energy.electricity",
    category: "energy",
    country: "GLOBAL",
    value: round(world.intensity / 1000, 6),
    unit: "kWh",
    label: { es: "Electricidad de la red", en: "Grid electricity" },
    sourceId: "ember-2025",
    sourceYear: String(world.year),
  });

  for (const [iso3, rec] of latest) {
    if (iso3 === "WORLD" || rec.areaType !== "Country or economy") continue;
    const code = countries.alpha3ToAlpha2(iso3);
    if (!code) continue;
    const nameEs = countries.getName(code, "es") ?? rec.area;
    const nameEn = countries.getName(code, "en") ?? rec.area;
    factors.push({
      id: "energy.electricity",
      category: "energy",
      country: code,
      value: round(rec.intensity / 1000, 6),
      unit: "kWh",
      label: { es: "Electricidad de la red", en: "Grid electricity" },
      sourceId: "ember-2025",
      sourceYear: String(rec.year),
    });
    countriesOut.push({
      code,
      name: { es: nameEs, en: nameEn },
      electricityYear: String(rec.year),
    });
  }

  countriesOut.sort((a, b) => a.name.es.localeCompare(b.name.es, "es"));
  return { factors, countries: countriesOut };
}

// ---------------------------------------------------------------------------
// Our World in Data / Poore & Nemecek (alimentación)
// ---------------------------------------------------------------------------

const FOOD_SPECS: Array<{ owid: string; id: string; es: string; en: string }> = [
  { owid: "Beef (beef herd)", id: "food.beef", es: "Carne de res", en: "Beef" },
  { owid: "Lamb & Mutton", id: "food.lamb", es: "Cordero", en: "Lamb" },
  { owid: "Pig Meat", id: "food.pork", es: "Cerdo", en: "Pork" },
  { owid: "Poultry Meat", id: "food.poultry", es: "Pollo", en: "Poultry" },
  { owid: "Fish (farmed)", id: "food.farmed-fish", es: "Pescado de granja", en: "Farmed fish" },
  { owid: "Cheese", id: "food.cheese", es: "Queso", en: "Cheese" },
  { owid: "Milk", id: "food.milk", es: "Leche", en: "Milk" },
  { owid: "Eggs", id: "food.eggs", es: "Huevos", en: "Eggs" },
  { owid: "Rice", id: "food.rice", es: "Arroz", en: "Rice" },
  { owid: "Wheat & Rye", id: "food.wheat", es: "Trigo y centeno", en: "Wheat and rye" },
  { owid: "Tofu", id: "food.tofu", es: "Tofu", en: "Tofu" },
  { owid: "Tomatoes", id: "food.tomatoes", es: "Tomates", en: "Tomatoes" },
  { owid: "Potatoes", id: "food.potatoes", es: "Papas", en: "Potatoes" },
  { owid: "Other Vegetables", id: "food.vegetables", es: "Otras verduras", en: "Other vegetables" },
  { owid: "Apples", id: "food.apples", es: "Manzanas", en: "Apples" },
  { owid: "Bananas", id: "food.bananas", es: "Plátanos", en: "Bananas" },
];

function buildFoodFactors(buffer: Buffer): FactorRecord[] {
  const rows = parse(buffer, { columns: true, skip_empty_lines: true }) as Record<string, string>[];
  const factors: FactorRecord[] = [];
  for (const spec of FOOD_SPECS) {
    const matches = rows.filter((r) => r.Entity === spec.owid);
    if (matches.length === 0) throw new Error(`Alimento no encontrado en OWID: ${spec.owid}`);
    const latest = matches.reduce((a, b) => (Number(b.Year) > Number(a.Year) ? b : a));
    factors.push({
      id: spec.id,
      category: "food",
      country: "GLOBAL",
      value: round(Number(latest["Greenhouse gas emissions per kilogram"]), 6),
      unit: "kg",
      label: { es: spec.es, en: spec.en },
      sourceId: "poore-nemecek-owid",
      sourceYear: String(latest.Year),
    });
  }
  return factors;
}

// ---------------------------------------------------------------------------
// Ensamblado
// ---------------------------------------------------------------------------

interface CountryRecord {
  code: string;
  name: { es: string; en: string };
  electricityYear: string;
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

async function main(): Promise<void> {
  console.log("Descargando fuentes…");
  const [desnzBuf, emberBuf, owidBuf] = await Promise.all([
    download(DESNZ_URL, "desnz-2026.xlsx"),
    download(EMBER_URL, "ember-yearly.csv"),
    download(OWID_URL, "owid-food.csv"),
  ]);

  const desnz = buildDesnzFactors(readDesnz(desnzBuf));
  const energy = buildEnergyFactors(readEmber(emberBuf));
  const food = buildFoodFactors(owidBuf);

  const sources: SourceRecord[] = [
    {
      id: "desnz-2026",
      name: "UK Government GHG Conversion Factors for Company Reporting 2026 (DESNZ)",
      url: DESNZ_PAGE,
      year: "2026",
      license: "Open Government Licence v3.0",
      licenseStatus: "verificada",
      attribution:
        "Contains public sector information licensed under the Open Government Licence v3.0. Source: DESNZ, GHG Conversion Factors 2026.",
    },
    {
      id: "ember-2025",
      name: "Ember, Yearly Electricity Data",
      url: EMBER_PAGE,
      year: "2025",
      license: "CC BY 4.0",
      licenseStatus: "verificada",
      attribution: "Source: Ember, Yearly Electricity Data (CC BY 4.0).",
    },
    {
      id: "poore-nemecek-owid",
      name: "Poore & Nemecek (2018), processed by Our World in Data",
      url: OWID_PAGE,
      year: "2018",
      license: "Pendiente de verificar (datos de terceros; ver docs/factores/README.md)",
      licenseStatus: "pendiente",
      attribution:
        "Poore, J. & Nemecek, T. (2018). Reducing food's environmental impacts through producers and consumers. Science 360(6392).",
    },
  ];

  const factors = [...desnz, ...energy.factors, ...food].sort((a, b) =>
    a.id === b.id ? a.country.localeCompare(b.country) : a.id.localeCompare(b.id),
  );

  // Comprobaciones: cada identificador debe tener respaldo GLOBAL.
  const ids = new Set(factors.map((f) => f.id));
  for (const id of ids) {
    if (!factors.some((f) => f.id === id && f.country === "GLOBAL")) {
      throw new Error(`Falta el factor GLOBAL de ${id}`);
    }
  }

  const seed = {
    generatedAt: new Date().toISOString(),
    note: "Generado por scripts/build-factors.ts. No editar a mano.",
    sources,
    countries: energy.countries,
    factors,
  };

  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(seed, null, 2)}\n`, "utf8");
  console.log(
    `Listo: ${factors.length} factores, ${energy.countries.length} países con electricidad -> ${OUTPUT}`,
  );
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
