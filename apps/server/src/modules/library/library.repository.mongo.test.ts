import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mongoLibraryRepository } from "./library.repository.js";

let server: MongoMemoryServer;

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri());
  await mongoose.connection.syncIndexes();
}, 180_000);

afterAll(async () => {
  await mongoose.disconnect();
  await server.stop();
});

const source = { name: "GBIF", url: "https://www.gbif.org/species/1", license: "CC BY 4.0" };
const speciesFields = (scientificName: string, es: string[]) => ({
  scientificName,
  commonNames: { es, en: [] },
  taxonGroup: "Mammalia",
  iucnStatus: null,
  reportedStatuses: [],
});

describe("repositorio de biblioteca en Mongo", () => {
  it("crea, actualiza y respeta las fichas publicadas por identificador externo", async () => {
    const first = await mongoLibraryRepository.upsertDraft({
      kind: "species",
      externalId: "gbif:10",
      source,
      fields: speciesFields("Puma concolor", ["puma"]),
    });
    expect(first.action).toBe("created");

    const second = await mongoLibraryRepository.upsertDraft({
      kind: "species",
      externalId: "gbif:10",
      source,
      fields: speciesFields("Puma concolor", ["puma", "león"]),
    });
    expect(second).toEqual({ id: first.id, action: "updated" });

    await mongoLibraryRepository.publish(first.id, "2026-06-01T00:00:00.000Z");
    const third = await mongoLibraryRepository.upsertDraft({
      kind: "species",
      externalId: "gbif:10",
      source,
      fields: speciesFields("Otro nombre", []),
    });
    expect(third).toEqual({ id: first.id, action: "kept" });
    const stored = await mongoLibraryRepository.findById(first.id);
    expect(stored?.fields).toMatchObject({ scientificName: "Puma concolor" });
  });

  it("busca por texto y pagina solo entre fichas publicadas", async () => {
    const ids: string[] = [];
    for (const [externalId, name] of [
      ["gbif:20", "Ocelote"],
      ["gbif:21", "Tigrillo"],
      ["gbif:22", "Ocelote de la costa"],
    ] as const) {
      const { id } = await mongoLibraryRepository.upsertDraft({
        kind: "species",
        externalId,
        source,
        fields: speciesFields(`Leopardus ${name}`, [name]),
      });
      ids.push(id);
    }
    // Sin publicar, ninguna aparece en el listado público.
    const beforePublishing = await mongoLibraryRepository.listPublished({
      kind: "species",
      q: "ocelote",
      offset: 0,
      limit: 10,
    });
    expect(beforePublishing).toHaveLength(0);

    await mongoLibraryRepository.publish(ids[0]!, "2026-06-01T00:00:00.000Z");
    await mongoLibraryRepository.publish(ids[2]!, "2026-06-02T00:00:00.000Z");

    const matches = await mongoLibraryRepository.listPublished({
      kind: "species",
      q: "ocelote",
      offset: 0,
      limit: 10,
    });
    expect(matches.map((r) => r.id)).toEqual([ids[2], ids[0]]);

    const firstPage = await mongoLibraryRepository.listPublished({
      kind: "species",
      q: "ocelote",
      offset: 0,
      limit: 1,
    });
    expect(firstPage.map((r) => r.id)).toEqual([ids[2]]);
    const secondPage = await mongoLibraryRepository.listPublished({
      kind: "species",
      q: "ocelote",
      offset: 1,
      limit: 1,
    });
    expect(secondPage.map((r) => r.id)).toEqual([ids[0]]);
  });

  it("filtra áreas naturales por país y escapa el texto de búsqueda", async () => {
    const area = (name: string, countryCode: string) => ({
      name: { es: name, en: name },
      description: { es: "d", en: "d" },
      protectionCategory: "II",
      countryCode,
      areaKm2: null,
    });
    const mx = await mongoLibraryRepository.upsertDraft({
      kind: "natural-area",
      externalId: null,
      source,
      fields: area("Reserva (Norte)", "MX"),
    });
    const es = await mongoLibraryRepository.upsertDraft({
      kind: "natural-area",
      externalId: null,
      source,
      fields: area("Parque Sur", "ES"),
    });
    await mongoLibraryRepository.publish(mx.id, "2026-06-03T00:00:00.000Z");
    await mongoLibraryRepository.publish(es.id, "2026-06-03T00:00:00.000Z");

    const byCountry = await mongoLibraryRepository.listPublished({
      kind: "natural-area",
      country: "ES",
      offset: 0,
      limit: 10,
    });
    expect(byCountry.map((r) => r.id)).toEqual([es.id]);

    // Los paréntesis se tratan como texto literal, no como expresión regular.
    const literal = await mongoLibraryRepository.listPublished({
      kind: "natural-area",
      q: "(norte)",
      offset: 0,
      limit: 10,
    });
    expect(literal.map((r) => r.id)).toEqual([mx.id]);
  });

  it("lista borradores y los publica", async () => {
    const { id } = await mongoLibraryRepository.upsertDraft({
      kind: "species",
      externalId: "gbif:30",
      source,
      fields: speciesFields("Ara macao", ["guacamaya"]),
    });
    const drafts = await mongoLibraryRepository.listDrafts();
    expect(drafts.some((d) => d.id === id)).toBe(true);

    const published = await mongoLibraryRepository.publish(id, "2026-06-04T00:00:00.000Z");
    expect(published).toMatchObject({
      status: "publicado",
      reviewedAt: "2026-06-04T00:00:00.000Z",
    });
    expect(await mongoLibraryRepository.publish("no-es-id", "2026-06-04T00:00:00.000Z")).toBeNull();
    expect(await mongoLibraryRepository.findPublished("species", "no-es-id")).toBeNull();
  });
});
