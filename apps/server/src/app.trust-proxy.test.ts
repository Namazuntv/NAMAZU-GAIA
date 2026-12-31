import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { createTestApp, TEST_CLIENT_ORIGIN } from "./testing/test-app.js";

describe("proxy de confianza", () => {
  it("sin configurar, Express no confía en cabeceras reenviadas", () => {
    const { container } = createTestApp();
    const app = createApp({ clientOrigin: TEST_CLIENT_ORIGIN, container });
    expect(app.get("trust proxy")).toBe(false);
  });

  it("con TRUST_PROXY, la app usa la IP reenviada por el proxy", () => {
    const { container } = createTestApp();
    const app = createApp({ clientOrigin: TEST_CLIENT_ORIGIN, container, trustProxy: 1 });
    expect(app.get("trust proxy")).toBe(1);
  });
});
