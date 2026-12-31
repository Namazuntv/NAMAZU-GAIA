import { describe, expect, it } from "vitest";
import { entryFixture } from "./fixtures";
import {
  buildInput,
  currentPeriod,
  emptyCategoryTotals,
  fieldsByCategory,
  formatAxisTick,
  formatDate,
  formatKg,
  formatPercent,
  hasAnyAmount,
  localeOf,
  localized,
  monthlyTotals,
} from "./model";

describe("idioma y textos localizados", () => {
  it("localeOf solo acepta inglés; cualquier otro valor cae en español", () => {
    expect(localeOf("en")).toBe("en");
    expect(localeOf("es-MX")).toBe("es");
    expect(localeOf(undefined)).toBe("es");
  });

  it("localized elige el texto del idioma pedido", () => {
    expect(localized({ es: "Gasolina", en: "Petrol" }, "en")).toBe("Petrol");
    expect(localized({ es: "Gasolina", en: "Petrol" }, "es")).toBe("Gasolina");
  });
});

describe("periodo", () => {
  it("formatea el mes actual como AAAA-MM con cero a la izquierda", () => {
    expect(currentPeriod(new Date(2026, 4, 15))).toBe("2026-05");
    expect(currentPeriod(new Date(2026, 11, 1))).toBe("2026-12");
  });
});

describe("buildInput", () => {
  it("sin cantidades produce una entrada válida y vacía", () => {
    const result = buildInput({}, null, undefined);
    expect(result.ok).toBe(true);
    if (result.ok) expect(hasAnyAmount(result.input)).toBe(false);
  });

  it("omite campos vacíos o solo con espacios", () => {
    const result = buildInput({ carPetrolKm: "   ", beefKg: "" }, null, undefined);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.input.carPetrolKm).toBeUndefined();
  });

  it("acepta coma decimal como en español", () => {
    const result = buildInput({ carPetrolKm: "12,5" }, "MX", "2026-05");
    expect(result).toEqual({
      ok: true,
      input: { carPetrolKm: 12.5, country: "MX", period: "2026-05" },
    });
  });

  it("señala el campo que no es numérico", () => {
    expect(buildInput({ carPetrolKm: "abc" }, null, undefined)).toEqual({
      ok: false,
      field: "carPetrolKm",
    });
  });

  it("señala el campo fuera de límite o negativo", () => {
    expect(buildInput({ beefKg: "-1" }, null, undefined)).toEqual({ ok: false, field: "beefKg" });
    expect(buildInput({ beefKg: "999999" }, null, undefined)).toEqual({
      ok: false,
      field: "beefKg",
    });
  });

  it("señala el periodo mal formado", () => {
    expect(buildInput({}, null, "2026-13")).toEqual({ ok: false, field: "period" });
  });
});

describe("hasAnyAmount y categorías", () => {
  it("detecta si hay alguna cantidad", () => {
    const empty = buildInput({}, null, undefined);
    const filled = buildInput({ landfillKg: "2" }, null, undefined);
    if (empty.ok) expect(hasAnyAmount(empty.input)).toBe(false);
    if (filled.ok) expect(hasAnyAmount(filled.input)).toBe(true);
  });

  it("agrupa los campos del catálogo por categoría", () => {
    const grouped = fieldsByCategory([
      {
        key: "a",
        category: "transport",
        unit: "km",
        max: 1,
        label: { es: "a", en: "a" },
        factorId: "x",
      },
      {
        key: "b",
        category: "waste",
        unit: "kg",
        max: 1,
        label: { es: "b", en: "b" },
        factorId: "y",
      },
    ]);
    expect(grouped.transport.map((f) => f.key)).toEqual(["a"]);
    expect(grouped.food).toEqual([]);
    expect(grouped.waste.map((f) => f.key)).toEqual(["b"]);
  });

  it("emptyCategoryTotals devuelve las cuatro categorías en cero", () => {
    expect(emptyCategoryTotals()).toEqual({ transport: 0, energy: 0, food: 0, waste: 0 });
  });
});

describe("monthlyTotals", () => {
  it("suma por mes, cuenta cálculos y ordena cronológicamente", () => {
    const totals = monthlyTotals([
      entryFixture({ id: "a", period: "2026-05", totalKgCo2e: 10 }),
      entryFixture({ id: "b", period: "2026-04", totalKgCo2e: 4.005 }),
      entryFixture({ id: "c", period: "2026-05", totalKgCo2e: 2.5 }),
    ]);
    expect(totals).toEqual([
      { period: "2026-04", totalKgCo2e: 4.01, entries: 1 },
      { period: "2026-05", totalKgCo2e: 12.5, entries: 2 },
    ]);
  });

  it("sin cálculos devuelve una lista vacía", () => {
    expect(monthlyTotals([])).toEqual([]);
  });
});

describe("formato numérico y de fecha", () => {
  it("formatKg usa una cifra decimal como máximo y separador del idioma", () => {
    expect(formatKg(1234.56, "en")).toBe("1,234.6");
    expect(formatKg(12.34, "es")).toBe("12,3");
  });

  it("formatAxisTick es completo por debajo de 10 000 y compacto a partir de ahí", () => {
    expect(formatAxisTick(1000, "en")).toBe("1,000");
    expect(formatAxisTick(20000, "en")).toBe("20K");
  });

  it("formatPercent redondea a porcentaje entero", () => {
    expect(formatPercent(0.5, "en")).toBe("50%");
    expect(formatPercent(0.123, "en")).toBe("12%");
  });

  it("formatDate incluye el año en la fecha localizada", () => {
    expect(formatDate("2026-05-20T12:00:00.000Z", "en")).toContain("2026");
  });
});
