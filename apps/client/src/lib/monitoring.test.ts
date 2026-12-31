import { describe, expect, it } from "vitest";
import { initMonitoring, scrubBreadcrumb, scrubClientEvent, stripQuery } from "./monitoring";

describe("limpieza de eventos del cliente", () => {
  it("quita la query y el fragmento, donde viaja el token de recuperación", () => {
    expect(stripQuery("https://app.example.org/restablecer?token=abc123#x")).toBe(
      "https://app.example.org/restablecer",
    );
    expect(stripQuery("https://app.example.org/perfil")).toBe("https://app.example.org/perfil");
  });

  it("borra la URL con token, las cookies, el cuerpo y las cabeceras de sesión", () => {
    const scrubbed = scrubClientEvent({
      request: {
        url: "https://app.example.org/restablecer?token=abc123",
        headers: { Cookie: "ng_rt=x", Authorization: "Bearer y", "User-Agent": "u" },
        cookies: { ng_rt: "x" },
        data: { password: "clave" },
      },
    });
    expect(scrubbed.request?.url).toBe("https://app.example.org/restablecer");
    expect(scrubbed.request?.headers).toEqual({ "User-Agent": "u" });
    expect(scrubbed.request).not.toHaveProperty("cookies");
    expect(scrubbed.request).not.toHaveProperty("data");
  });

  it("un evento sin petición se devuelve igual", () => {
    const event = { message: "error", request: undefined };
    expect(scrubClientEvent(event)).toBe(event);
  });

  it("limpia las URLs de las migas de navegación", () => {
    const crumb = scrubBreadcrumb({
      data: { from: "/perfil", to: "/restablecer?token=abc", other: 1 },
    });
    expect(crumb.data).toEqual({ from: "/perfil", to: "/restablecer", other: 1 });
  });

  it("una miga sin datos no falla", () => {
    expect(scrubBreadcrumb({})).toEqual({});
  });
});

describe("monitorización opcional del cliente", () => {
  it("sin DSN no se activa", () => {
    expect(initMonitoring(undefined, "test")).toBe(false);
    expect(initMonitoring("", "test")).toBe(false);
  });
});
