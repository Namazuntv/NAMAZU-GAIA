import { describe, expect, it } from "vitest";
import {
  currentStreak,
  daysBetween,
  isCompleted,
  longestStreak,
  progressDays,
  todayUtc,
} from "./challenge.rules.js";

describe("todayUtc", () => {
  it("usa la fecha UTC, no la local", () => {
    expect(todayUtc(new Date("2026-03-01T23:59:59.000Z"))).toBe("2026-03-01");
    expect(todayUtc(new Date("2026-03-02T00:00:00.000Z"))).toBe("2026-03-02");
  });
});

describe("daysBetween", () => {
  it("cuenta días completos, también a través de meses", () => {
    expect(daysBetween("2026-02-28", "2026-03-01")).toBe(1);
    expect(daysBetween("2026-06-10", "2026-06-08")).toBe(-2);
    expect(daysBetween("2026-06-10", "2026-06-10")).toBe(0);
  });
});

describe("progreso y completado", () => {
  it("cuenta días distintos, no registros repetidos el mismo día", () => {
    expect(progressDays(["2026-06-01", "2026-06-01", "2026-06-02"], 5)).toBe(2);
  });

  it("no pasa del objetivo", () => {
    expect(progressDays(["a", "b", "c", "d"], 3)).toBe(3);
  });

  it("completa al llegar al objetivo de días distintos", () => {
    expect(isCompleted(["2026-06-01", "2026-06-02"], 3)).toBe(false);
    expect(isCompleted(["2026-06-01", "2026-06-02", "2026-06-02", "2026-06-03"], 3)).toBe(true);
  });
});

describe("racha actual", () => {
  const today = "2026-06-10";

  it("es 0 sin registros", () => {
    expect(currentStreak([], today)).toBe(0);
  });

  it("cuenta días consecutivos hacia atrás desde hoy", () => {
    expect(currentStreak(["2026-06-08", "2026-06-09", "2026-06-10"], today)).toBe(3);
  });

  it("sigue viva si hoy todavía no hay registro pero ayer sí", () => {
    expect(currentStreak(["2026-06-08", "2026-06-09"], today)).toBe(2);
  });

  it("se rompe si el último registro tiene más de un día de antigüedad", () => {
    expect(currentStreak(["2026-06-07", "2026-06-08"], today)).toBe(0);
  });

  it("se corta en el primer hueco", () => {
    expect(currentStreak(["2026-06-05", "2026-06-08", "2026-06-09", "2026-06-10"], today)).toBe(3);
  });

  it("ignora registros duplicados del mismo día", () => {
    expect(currentStreak(["2026-06-09", "2026-06-10", "2026-06-10"], today)).toBe(2);
  });

  it("es 0 si el último registro es posterior a hoy", () => {
    expect(currentStreak(["2026-06-11"], today)).toBe(0);
  });
});

describe("racha más larga", () => {
  it("es 0 sin registros", () => {
    expect(longestStreak([])).toBe(0);
  });

  it("encuentra el tramo más largo aunque las fechas lleguen desordenadas", () => {
    const dates = ["2026-06-03", "2026-06-01", "2026-06-02", "2026-06-10", "2026-06-02"];
    expect(longestStreak(dates)).toBe(3);
  });
});
