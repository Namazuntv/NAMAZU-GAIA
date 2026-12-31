import request from "supertest";
import { describe, expect, it } from "vitest";
import { createTestApp } from "../../testing/test-app.js";

const user = { name: "Ana", email: "ana.carbono@example.com", password: "contraseña-segura" };

async function register(app: ReturnType<typeof createTestApp>["app"], account = user) {
  const res = await request(app).post("/api/auth/register").send(account);
  return { token: res.body.accessToken as string, id: (res.body.user as { id: string }).id };
}

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

describe("GET /api/carbon/catalog", () => {
  it("es público y expone campos, países y fuentes con licencia", async () => {
    const { app } = createTestApp();
    const res = await request(app).get("/api/carbon/catalog");
    expect(res.status).toBe(200);
    expect(res.body.fields.length).toBeGreaterThan(20);
    expect(res.body.countries.some((c: { code: string }) => c.code === "MX")).toBe(true);
    const food = (res.body.sources as { id: string; licenseStatus: string }[]).find(
      (s) => s.id === "poore-nemecek-owid",
    );
    expect(food?.licenseStatus).toBe("pendiente");
  });
});

describe("POST /api/carbon/calculate", () => {
  it("calcula sin sesión con el promedio global cuando no hay país", async () => {
    const { app } = createTestApp();
    const res = await request(app).post("/api/carbon/calculate").send({ electricityKwh: 100 });
    expect(res.status).toBe(200);
    expect(res.body.usedGlobalFactors).toBe(true);
    expect(res.body.totalKgCo2e).toBeCloseTo(45.8957, 2);
  });

  it("usa el país enviado en la petición", async () => {
    const { app } = createTestApp();
    const res = await request(app)
      .post("/api/carbon/calculate")
      .send({ country: "NO", electricityKwh: 100 });
    expect(res.body.countryCode).toBe("NO");
    expect(res.body.usedGlobalFactors).toBe(false);
  });

  it("usa el país del perfil cuando hay sesión y la petición no envía país", async () => {
    const { app } = createTestApp();
    const { token } = await register(app);
    await request(app).patch("/api/profile").set(bearer(token)).send({ countryCode: "SE" });
    const res = await request(app)
      .post("/api/carbon/calculate")
      .set(bearer(token))
      .send({ electricityKwh: 100 });
    expect(res.body.countryCode).toBe("SE");
  });

  it("rechaza entradas no válidas con 400", async () => {
    const { app } = createTestApp();
    const res = await request(app).post("/api/carbon/calculate").send({ carPetrolKm: "mucho" });
    expect(res.status).toBe(400);
  });
});

describe("historial de cálculos", () => {
  it("guardar exige sesión", async () => {
    const { app } = createTestApp();
    const res = await request(app).post("/api/carbon/entries").send({ carPetrolKm: 10 });
    expect(res.status).toBe(401);
  });

  it("recalcula el total en el servidor e ignora cualquier total del cliente", async () => {
    const { app } = createTestApp();
    const { token } = await register(app);
    const res = await request(app)
      .post("/api/carbon/entries")
      .set(bearer(token))
      .send({ period: "2026-05", carPetrolKm: 100, totalKgCo2e: 1 });
    // El campo totalKgCo2e no existe en la entrada: el esquema estricto lo rechaza.
    expect(res.status).toBe(400);

    const ok = await request(app)
      .post("/api/carbon/entries")
      .set(bearer(token))
      .send({ period: "2026-05", carPetrolKm: 100 });
    expect(ok.status).toBe(201);
    expect(ok.body.period).toBe("2026-05");
    expect(ok.body.totalKgCo2e).toBeCloseTo(16.15, 2);
  });

  it("lista solo los cálculos del propio usuario", async () => {
    const { app } = createTestApp();
    const ana = await register(app);
    const luis = await register(app, {
      name: "Luis",
      email: "luis.carbono@example.com",
      password: "otra-clave-segura",
    });
    await request(app).post("/api/carbon/entries").set(bearer(ana.token)).send({ carPetrolKm: 10 });

    const mine = await request(app).get("/api/carbon/entries").set(bearer(ana.token));
    const theirs = await request(app).get("/api/carbon/entries").set(bearer(luis.token));
    expect(mine.body.entries).toHaveLength(1);
    expect(theirs.body.entries).toHaveLength(0);
    expect(mine.body.entries[0].userId).toBeUndefined();
  });

  it("no permite borrar cálculos ajenos y sí los propios", async () => {
    const { app } = createTestApp();
    const ana = await register(app);
    const luis = await register(app, {
      name: "Luis",
      email: "luis.b@example.com",
      password: "otra-clave-segura",
    });
    const created = await request(app)
      .post("/api/carbon/entries")
      .set(bearer(ana.token))
      .send({ carPetrolKm: 10 });
    const entryId = created.body.id as string;

    const forbidden = await request(app)
      .delete(`/api/carbon/entries/${entryId}`)
      .set(bearer(luis.token));
    expect(forbidden.status).toBe(404);

    const removed = await request(app)
      .delete(`/api/carbon/entries/${entryId}`)
      .set(bearer(ana.token));
    expect(removed.status).toBe(204);
  });
});

describe("cálculos y datos de la cuenta", () => {
  it("el exportador incluye los cálculos y borrar la cuenta los elimina", async () => {
    const { app } = createTestApp();
    const { token } = await register(app);
    await request(app).post("/api/carbon/entries").set(bearer(token)).send({ carPetrolKm: 10 });

    const exported = await request(app).get("/api/profile/export").set(bearer(token));
    expect(exported.body.calculations).toHaveLength(1);

    const removed = await request(app)
      .delete("/api/profile")
      .set(bearer(token))
      .send({ password: user.password });
    expect(removed.status).toBe(204);
  });
});
