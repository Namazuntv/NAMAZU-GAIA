import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, localeSchema } from "./locale.js";
import { healthResponseSchema } from "./health.js";

describe("localeSchema", () => {
  it("acepta español e inglés", () => {
    expect(localeSchema.parse("es")).toBe("es");
    expect(localeSchema.parse("en")).toBe("en");
  });

  it("rechaza otros idiomas", () => {
    expect(() => localeSchema.parse("fr")).toThrow();
  });

  it("usa español como idioma por defecto", () => {
    expect(DEFAULT_LOCALE).toBe("es");
  });
});

describe("healthResponseSchema", () => {
  it("valida una respuesta de salud correcta", () => {
    const parsed = healthResponseSchema.parse({
      status: "ok",
      service: "server",
      version: "0.1.0",
      timestamp: new Date().toISOString(),
    });
    expect(parsed.status).toBe("ok");
  });
});
