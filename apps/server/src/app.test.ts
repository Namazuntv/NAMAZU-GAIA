import request from "supertest";
import { describe, expect, it } from "vitest";
import { healthResponseSchema } from "@namazu/shared";
import { createApp } from "./app.js";

const app = createApp({ clientOrigin: "http://localhost:5173" });

describe("API base", () => {
  it("responde al health check con un contrato válido", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(healthResponseSchema.parse(res.body).status).toBe("ok");
  });

  it("devuelve 404 con formato uniforme en rutas desconocidas", async () => {
    const res = await request(app).get("/api/no-existe");
    expect(res.status).toBe(404);
    const body = res.body as { error: { code: string } };
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("incluye cabeceras de seguridad de Helmet", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("restringe CORS al origen del cliente y nunca refleja un origen ajeno", async () => {
    const res = await request(app).get("/api/health").set("Origin", "https://malicioso.example");
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(res.headers["access-control-allow-origin"]).not.toBe("https://malicioso.example");
  });
});
