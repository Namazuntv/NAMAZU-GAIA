import request from "supertest";
import { describe, expect, it } from "vitest";
import { createTestApp } from "../../testing/test-app.js";
import { seedChallenges } from "../challenges/challenge.seed.js";

const source = { name: "Fuente de prueba", url: "https://example.org/fuente", license: "CC0" };

const challengeInput = {
  key: "prueba-nueva",
  title: { es: "Reto de prueba", en: "Test challenge" },
  description: { es: "Descripción.", en: "Description." },
  category: "energy",
  targetDays: 4,
  points: 12,
  active: true,
};

const placeInput = {
  name: "Punto de prueba",
  category: "recycling",
  address: null,
  location: { lat: 19.43, lng: -99.13 },
  source,
  published: false,
};

const areaInput = {
  source,
  fields: {
    name: { es: "Reserva de prueba", en: "Test reserve" },
    description: { es: "Área de prueba.", en: "Test area." },
    protectionCategory: "II",
    countryCode: "MX",
    areaKm2: 10,
    location: { lat: 19.4, lng: -99.1 },
  },
};

async function setup() {
  const testApp = createTestApp();
  await seedChallenges(testApp.repos.challenges);
  const preferences = { locale: "es", theme: "light" } as const;
  const admin = await testApp.repos.users.create({
    name: "Ada",
    email: "ada@example.com",
    passwordHash: "no-se-usa",
    role: "admin",
    countryCode: null,
    preferences,
  });
  const member = await testApp.repos.users.create({
    name: "Mario",
    email: "mario@example.com",
    passwordHash: "no-se-usa",
    role: "user",
    countryCode: null,
    preferences,
  });
  const tokens = testApp.container.tokens;
  return {
    ...testApp,
    adminAuth: { Authorization: `Bearer ${tokens.signAccess({ sub: admin.id, role: "admin" })}` },
    memberAuth: { Authorization: `Bearer ${tokens.signAccess({ sub: member.id, role: "user" })}` },
    // Token que dice "admin" pero la cuenta ya no lo es: el rol se comprueba también en la base de datos.
    demotedAuth: {
      Authorization: `Bearer ${tokens.signAccess({ sub: member.id, role: "admin" })}`,
    },
  };
}

describe("acceso al panel", () => {
  it("sin sesión responde 401", async () => {
    const { app } = await setup();
    expect((await request(app).get("/api/admin/challenges")).status).toBe(401);
  });

  it("con cuenta normal responde 403", async () => {
    const { app, memberAuth } = await setup();
    const res = await request(app).get("/api/admin/challenges").set(memberAuth);
    expect(res.status).toBe(403);
  });

  it("si el token dice admin pero la cuenta ya no lo es, responde 403", async () => {
    const { app, demotedAuth } = await setup();
    const res = await request(app).get("/api/admin/challenges").set(demotedAuth);
    expect(res.status).toBe(403);
  });

  it("con rol admin en token y cuenta responde 200", async () => {
    const { app, adminAuth } = await setup();
    expect((await request(app).get("/api/admin/challenges").set(adminAuth)).status).toBe(200);
  });
});

describe("retos en el panel", () => {
  it("lista también los inactivos y crea uno nuevo", async () => {
    const { app, adminAuth } = await setup();
    const created = await request(app)
      .post("/api/admin/challenges")
      .set(adminAuth)
      .send({ ...challengeInput, active: false });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ key: "prueba-nueva", active: false });

    const list = await request(app).get("/api/admin/challenges").set(adminAuth);
    expect(list.body.challenges.some((c: { key: string }) => c.key === "prueba-nueva")).toBe(true);
  });

  it("rechaza una clave repetida con 409 y una clave con formato incorrecto con 400", async () => {
    const { app, adminAuth } = await setup();
    const repeated = await request(app)
      .post("/api/admin/challenges")
      .set(adminAuth)
      .send({ ...challengeInput, key: "bici-o-pie" });
    expect(repeated.status).toBe(409);

    const badKey = await request(app)
      .post("/api/admin/challenges")
      .set(adminAuth)
      .send({ ...challengeInput, key: "Clave Mala" });
    expect(badKey.status).toBe(400);
  });

  it("edita un reto sin cambiar su clave", async () => {
    const { app, adminAuth, repos } = await setup();
    const existing = (await repos.challenges.listActive()).find((c) => c.key === "composta");
    const res = await request(app)
      .put(`/api/admin/challenges/${existing!.id}`)
      .set(adminAuth)
      .send({ ...challengeInput, key: "otra-clave", points: 25 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ key: "composta", points: 25 });
  });

  it("responde 404 al editar un reto que no existe", async () => {
    const { app, adminAuth } = await setup();
    const res = await request(app)
      .put("/api/admin/challenges/no-existe")
      .set(adminAuth)
      .send(challengeInput);
    expect(res.status).toBe(404);
  });
});

describe("lugares", () => {
  it("un lugar no publicado no aparece en el mapa; al publicarlo sí", async () => {
    const { app, adminAuth } = await setup();
    const created = await request(app).post("/api/admin/places").set(adminAuth).send(placeInput);
    expect(created.status).toBe(201);
    const id = created.body.id as string;

    expect((await request(app).get("/api/places")).body.places).toHaveLength(0);

    const published = await request(app)
      .put(`/api/admin/places/${id}`)
      .set(adminAuth)
      .send({ ...placeInput, published: true });
    expect(published.status).toBe(200);

    const publicList = await request(app).get("/api/places");
    expect(publicList.body.places).toEqual([
      expect.objectContaining({
        id,
        name: "Punto de prueba",
        location: { lat: 19.43, lng: -99.13 },
      }),
    ]);
  });

  it("valida la ubicación y borra; un segundo borrado responde 404", async () => {
    const { app, adminAuth } = await setup();
    const bad = await request(app)
      .post("/api/admin/places")
      .set(adminAuth)
      .send({ ...placeInput, location: { lat: 200, lng: 0 } });
    expect(bad.status).toBe(400);

    const created = await request(app).post("/api/admin/places").set(adminAuth).send(placeInput);
    const id = created.body.id as string;
    expect((await request(app).delete(`/api/admin/places/${id}`).set(adminAuth)).status).toBe(204);
    expect((await request(app).delete(`/api/admin/places/${id}`).set(adminAuth)).status).toBe(404);
  });
});

describe("fichas de área natural en el panel", () => {
  it("crea un borrador, lo publica y aparece en la biblioteca pública", async () => {
    const { app, adminAuth } = await setup();
    const created = await request(app)
      .post("/api/admin/natural-areas")
      .set(adminAuth)
      .send(areaInput);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ kind: "natural-area", status: "borrador" });
    const id = created.body.id as string;

    const before = await request(app).get("/api/library?kind=natural-area");
    expect(before.body.entries).toHaveLength(0);

    const published = await request(app)
      .post(`/api/admin/natural-areas/${id}/publish`)
      .set(adminAuth);
    expect(published.body).toMatchObject({ status: "publicado" });
    expect(published.body.reviewedAt).not.toBeNull();

    const after = await request(app).get("/api/library?kind=natural-area");
    expect(after.body.entries).toHaveLength(1);
    expect(after.body.entries[0]).toMatchObject({ id, location: { lat: 19.4, lng: -99.1 } });
  });

  it("edita y borra; no toca fichas de otro tipo", async () => {
    const { app, adminAuth, container } = await setup();
    const created = await request(app)
      .post("/api/admin/natural-areas")
      .set(adminAuth)
      .send(areaInput);
    const id = created.body.id as string;

    const edited = await request(app)
      .put(`/api/admin/natural-areas/${id}`)
      .set(adminAuth)
      .send({ ...areaInput, fields: { ...areaInput.fields, areaKm2: 99 } });
    expect(edited.body.areaKm2).toBe(99);

    const species = await container.library.saveDraft({
      kind: "species",
      externalId: "gbif:99",
      source,
      fields: {
        scientificName: "Lynx rufus",
        commonNames: { es: [], en: [] },
        taxonGroup: "Mammalia",
        iucnStatus: null,
        reportedStatuses: [],
      },
    });
    expect(
      (await request(app).delete(`/api/admin/natural-areas/${species.id}`).set(adminAuth)).status,
    ).toBe(404);

    expect(
      (await request(app).delete(`/api/admin/natural-areas/${id}`).set(adminAuth)).status,
    ).toBe(204);
    const list = await request(app).get("/api/admin/natural-areas").set(adminAuth);
    expect(list.body.areas.some((a: { id: string }) => a.id === id)).toBe(false);
  });
});

describe("registro de acciones del panel", () => {
  it("guarda quién hizo cada cambio, sobre qué objeto y cuándo, en orden", async () => {
    const { app, adminAuth, stores } = await setup();
    const adminId = [...stores.users.values()].find((u) => u.role === "admin")?.id;
    const created = await request(app).post("/api/admin/places").set(adminAuth).send(placeInput);
    const id = created.body.id as string;
    await request(app)
      .put(`/api/admin/places/${id}`)
      .set(adminAuth)
      .send({ ...placeInput, published: true });
    await request(app).delete(`/api/admin/places/${id}`).set(adminAuth);

    expect(stores.adminEvents.map((e) => [e.action, e.targetType, e.targetId, e.actorId])).toEqual([
      ["place.create", "place", id, adminId],
      ["place.update", "place", id, adminId],
      ["place.delete", "place", id, adminId],
    ]);
    expect(stores.adminEvents.every((e) => e.at instanceof Date)).toBe(true);
  });

  it("no registra nada cuando la petición se rechaza o no cambia nada", async () => {
    const { app, adminAuth, memberAuth, stores } = await setup();
    await request(app).post("/api/admin/places").set(memberAuth).send(placeInput);
    await request(app).put("/api/admin/places/no-existe").set(adminAuth).send(placeInput);
    await request(app).post("/api/admin/places").set(adminAuth).send({ name: "" });
    expect(stores.adminEvents).toHaveLength(0);
  });
});
