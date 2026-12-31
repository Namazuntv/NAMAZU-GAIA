import request from "supertest";
import { describe, expect, it } from "vitest";
import { createTestApp } from "../../testing/test-app.js";

const source = { name: "GBIF", url: "https://www.gbif.org/species/1", license: "CC BY 4.0" };
const fields = {
  scientificName: "Lynx rufus",
  commonNames: { es: ["lince rojo"], en: ["bobcat"] },
  taxonGroup: "Mammalia",
  iucnStatus: "LC",
  reportedStatuses: [],
};

async function seed() {
  const app = createTestApp();
  const published = await app.container.library.saveDraft({
    kind: "species",
    externalId: "gbif:1",
    source,
    fields,
  });
  await app.container.library.publish(published.id);
  const draft = await app.container.library.saveDraft({
    kind: "species",
    externalId: "gbif:2",
    source: { ...source, url: "https://www.gbif.org/species/2" },
    fields: { ...fields, scientificName: "Lynx lynx" },
  });
  return { ...app, publishedId: published.id, draftId: draft.id };
}

describe("GET /api/library", () => {
  it("lista solo fichas publicadas y devuelve la forma pública", async () => {
    const { app, publishedId } = await seed();
    const res = await request(app).get("/api/library?kind=species");
    expect(res.status).toBe(200);
    expect(res.body.entries).toHaveLength(1);
    expect(res.body.entries[0]).toMatchObject({ id: publishedId, kind: "species" });
    expect(res.body.entries[0].status).toBeUndefined();
    expect(res.body.entries[0].externalId).toBeUndefined();
    expect(res.body.hasMore).toBe(false);
  });

  it("filtra por texto", async () => {
    const { app } = await seed();
    const res = await request(app).get("/api/library?q=bobcat");
    expect(res.body.entries).toHaveLength(1);
    const none = await request(app).get("/api/library?q=jaguar");
    expect(none.body.entries).toHaveLength(0);
  });

  it("rechaza parámetros no válidos con 400", async () => {
    const { app } = await seed();
    expect((await request(app).get("/api/library?kind=planta")).status).toBe(400);
    expect((await request(app).get("/api/library?limit=999")).status).toBe(400);
  });
});

describe("GET /api/library/:kind/:id", () => {
  it("devuelve la ficha publicada", async () => {
    const { app, publishedId } = await seed();
    const res = await request(app).get(`/api/library/species/${publishedId}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ scientificName: "Lynx rufus" });
  });

  it("responde 404 para un borrador, aunque la URL sea correcta", async () => {
    const { app, draftId } = await seed();
    const res = await request(app).get(`/api/library/species/${draftId}`);
    expect(res.status).toBe(404);
  });

  it("responde 400 si el tipo no existe", async () => {
    const { app, publishedId } = await seed();
    const res = await request(app).get(`/api/library/planta/${publishedId}`);
    expect(res.status).toBe(400);
  });
});
