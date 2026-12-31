import {
  CARBON_CATEGORIES,
  CARBON_LINES,
  carbonInputSchema,
  type CarbonCatalog,
  type CarbonCategory,
  type CarbonEntry,
  type CarbonInput,
  type Locale,
} from "@namazu/shared";

/** Valores tecleados en la calculadora, tal cual los escribe la persona. */
export type AmountDraft = Record<string, string | undefined>;

export type BuildResult = { ok: true; input: CarbonInput } | { ok: false; field: string };

export function localeOf(language: string | undefined): Locale {
  return language === "en" ? "en" : "es";
}

export function localized(text: { es: string; en: string }, locale: Locale): string {
  return text[locale];
}

/** Mes actual en formato AAAA-MM, según la hora local de la persona. */
export function currentPeriod(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}

/**
 * Convierte el borrador en una entrada válida. Acepta coma decimal (es-MX, es-ES).
 * Un campo vacío se omite; uno no numérico o fuera de límite devuelve el campo con error.
 */
export function buildInput(
  draft: AmountDraft,
  country: string | null,
  period: string | undefined,
): BuildResult {
  const amounts: Record<string, number> = {};
  for (const line of CARBON_LINES) {
    const raw = draft[line.key]?.trim();
    if (!raw) continue;
    const value = Number(raw.replace(",", "."));
    if (!Number.isFinite(value)) return { ok: false, field: line.key };
    amounts[line.key] = value;
  }
  const parsed = carbonInputSchema.safeParse({ ...amounts, country, period });
  if (!parsed.success) {
    return { ok: false, field: String(parsed.error.issues[0]?.path[0] ?? "period") };
  }
  return { ok: true, input: parsed.data };
}

export function hasAnyAmount(input: CarbonInput): boolean {
  return CARBON_LINES.some((line) => input[line.key] !== undefined);
}

export function fieldsByCategory(
  fields: CarbonCatalog["fields"],
): Record<CarbonCategory, CarbonCatalog["fields"]> {
  const grouped: Record<CarbonCategory, CarbonCatalog["fields"]> = {
    transport: [],
    energy: [],
    food: [],
    waste: [],
  };
  for (const field of fields) grouped[field.category].push(field);
  return grouped;
}

export interface MonthlyTotal {
  period: string;
  totalKgCo2e: number;
  entries: number;
}

/** Suma los cálculos guardados por mes, en orden cronológico. */
export function monthlyTotals(entries: CarbonEntry[]): MonthlyTotal[] {
  const byPeriod = new Map<string, MonthlyTotal>();
  for (const entry of entries) {
    const current = byPeriod.get(entry.period) ?? {
      period: entry.period,
      totalKgCo2e: 0,
      entries: 0,
    };
    current.totalKgCo2e += entry.totalKgCo2e;
    current.entries += 1;
    byPeriod.set(entry.period, current);
  }
  return [...byPeriod.values()]
    .map((m) => ({ ...m, totalKgCo2e: Math.round(m.totalKgCo2e * 100) / 100 }))
    .sort((a, b) => a.period.localeCompare(b.period));
}

export function formatKg(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
}

/** Eje: completo por debajo de 10 000 y compacto a partir de ahí (una sola convención por eje). */
export function formatAxisTick(value: number, locale: Locale): string {
  if (Math.abs(value) < 10_000) {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
  }
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(
    value,
  );
}

export function formatPercent(fraction: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(
    fraction,
  );
}

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(iso));
}

export function emptyCategoryTotals(): Record<CarbonCategory, number> {
  return Object.fromEntries(CARBON_CATEGORIES.map((c) => [c, 0])) as Record<CarbonCategory, number>;
}
