import request from "supertest";
import { describe, expect, it } from "vitest";
import { createTestApp } from "./testing/test-app.js";

describe("límite general de la API (H2)", () => {
  it("responde 429 cuando una IP supera el máximo de peticiones de la ventana", async () => {
    const { app } = createTestApp({ apiRateLimitMax: 3 });
    for (let i = 0; i < 3; i += 1) {
      expect((await request(app).get("/api/carbon/catalog")).status).toBe(200);
    }
    expect((await request(app).get("/api/carbon/catalog")).status).toBe(429);
  });
});
