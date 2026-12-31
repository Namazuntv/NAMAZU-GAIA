import { describe, expect, it } from "vitest";
import { loadEnv } from "./env.js";

describe("loadEnv", () => {
  it("aplica valores por defecto en desarrollo", () => {
    const env = loadEnv({});
    expect(env.PORT).toBe(4000);
    expect(env.NODE_ENV).toBe("development");
  });

  it("rechaza un JWT_SECRET corto", () => {
    expect(() => loadEnv({ JWT_SECRET: "corto" })).toThrow(/JWT_SECRET/);
  });

  it("rechaza el secreto de desarrollo en producción", () => {
    expect(() => loadEnv({ NODE_ENV: "production" })).toThrow(/producción/);
  });

  it("convierte PORT a número", () => {
    expect(loadEnv({ PORT: "5050" }).PORT).toBe(5050);
  });
});
