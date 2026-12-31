import request from "supertest";
import { describe, expect, it } from "vitest";
import { createTestApp } from "../../testing/test-app.js";

describe("GET /api/air-quality", () => {
  it("sin fuente configurada responde no disponible", async () => {
    const { app } = createTestApp();
    const res = await request(app).get("/api/air-quality?lat=19.43&lng=-99.13");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ available: false, reading: null });
  });

  it("valida las coordenadas", async () => {
    const { app } = createTestApp();
    expect((await request(app).get("/api/air-quality?lat=95&lng=0")).status).toBe(400);
    expect((await request(app).get("/api/air-quality?lat=10")).status).toBe(400);
    expect((await request(app).get("/api/air-quality?lat=abc&lng=0")).status).toBe(400);
  });
});
