import { describe, expect, it } from "vitest";
import { loadEnv } from "./env.js";

describe("variables de despliegue", () => {
  it("TRUST_PROXY vale 0 por defecto y acepta un número de saltos", () => {
    expect(loadEnv({}).TRUST_PROXY).toBe(0);
    expect(loadEnv({ TRUST_PROXY: "1" }).TRUST_PROXY).toBe(1);
  });

  it("rechaza un número de proxies absurdo", () => {
    expect(() => loadEnv({ TRUST_PROXY: "50" })).toThrow(/TRUST_PROXY/);
  });

  it("SENTRY_DSN es opcional", () => {
    expect(loadEnv({}).SENTRY_DSN).toBeUndefined();
    expect(loadEnv({ SENTRY_DSN: "https://x@o0.ingest.sentry.io/1" }).SENTRY_DSN).toBeDefined();
  });
});
