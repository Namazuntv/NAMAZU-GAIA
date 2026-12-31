import { describe, expect, it } from "vitest";
import { captureError, initMonitoring, isMonitoringEnabled, scrubEvent } from "./monitoring.js";

describe("scrubEvent", () => {
  it("quita cabeceras de sesión, cookies y el cuerpo de la petición", () => {
    const scrubbed = scrubEvent({
      request: {
        headers: {
          authorization: "Bearer secreto",
          Cookie: "ng_rt=abc",
          "set-cookie": "ng_rt=abc",
          "user-agent": "navegador",
        },
        cookies: { ng_rt: "abc" },
        data: { password: "clave-en-claro" },
      },
    });
    expect(scrubbed.request?.headers).toEqual({ "user-agent": "navegador" });
    expect(scrubbed.request).not.toHaveProperty("cookies");
    expect(scrubbed.request).not.toHaveProperty("data");
  });

  it("un evento sin petición se devuelve igual", () => {
    const event = { message: "sin petición", request: undefined };
    expect(scrubEvent(event)).toBe(event);
  });

  it("una petición sin cabeceras no falla", () => {
    expect(scrubEvent({ request: { data: "x" } }).request).toEqual({});
  });
});

describe("monitorización opcional", () => {
  it("sin DSN no se activa y capturar errores no hace nada", () => {
    expect(initMonitoring({ dsn: undefined, environment: "test" })).toBe(false);
    expect(initMonitoring({ dsn: "", environment: "test" })).toBe(false);
    expect(isMonitoringEnabled()).toBe(false);
    expect(() => captureError(new Error("prueba"))).not.toThrow();
  });
});
