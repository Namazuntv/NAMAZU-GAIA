import { describe, expect, it } from "vitest";
import { AppError } from "../../core/errors.js";
import { createInMemoryRepos } from "../../testing/in-memory.js";
import { LibraryService } from "./library.service.js";

const source = {
  name: "Fuente de prueba",
  url: "https://example.org/ficha",
  license: "CC BY 4.0",
};

const speciesFields = {
  scientificName: "Panthera onca",
  commonNames: { es: ["jaguar"], en: ["jaguar"] },
  taxonGroup: "Mammalia",
  iucnStatus: null,
  reportedStatuses: ["NT"],
};

const areaFields = (name: string, countryCode: string) => ({
  name: { es: name, en: name },
  description: { es: "Descripción", en: "Description" },
  protectionCategory: "II",
  countryCode,
  areaKm2: 100,
});

function setup(now = new Date("2026-06-15T12:00:00.000Z")) {
  const { repos, stores } = createInMemoryRepos();
  const service = new LibraryService(repos.library, () => now);
  return { service, stores };
}

describe("LibraryService", () => {
  it("guarda borradores que no aparecen en el listado público", async () => {
    const { service } = setup();
    await service.saveDraft({
      kind: "species",
      externalId: "gbif:1",
      source,
      fields: speciesFields,
    });
    const list = await service.list({ kind: "species", offset: 0, limit: 24 });
    expect(list).toEqual({ entries: [], hasMore: false });
  });

  it("publica una ficha con la fecha de revisión y la muestra en el listado", async () => {
    const { service } = setup();
    const { id } = await service.saveDraft({
      kind: "species",
      externalId: "gbif:1",
      source,
      fields: speciesFields,
    });
    const published = await service.publish(id);
    expect(published.reviewedAt).toBe("2026-06-15T12:00:00.000Z");

    const list = await service.list({ kind: "species", offset: 0, limit: 24 });
    expect(list.entries).toHaveLength(1);
    expect(list.entries[0]).toMatchObject({ kind: "species", scientificName: "Panthera onca" });
  });

  it("no sobrescribe una ficha publicada al reimportar su identificador externo", async () => {
    const { service } = setup();
    const first = await service.saveDraft({
      kind: "species",
      externalId: "gbif:1",
      source,
      fields: speciesFields,
    });
    await service.publish(first.id);

    const again = await service.saveDraft({
      kind: "species",
      externalId: "gbif:1",
      source,
      fields: { ...speciesFields, scientificName: "Otro nombre" },
    });
    expect(again).toEqual({ id: first.id, action: "kept" });
    const detail = await service.getPublished("species", first.id);
    expect(detail).toMatchObject({ scientificName: "Panthera onca" });
  });

  it("actualiza un borrador al reimportar", async () => {
    const { service } = setup();
    await service.saveDraft({
      kind: "species",
      externalId: "gbif:2",
      source,
      fields: speciesFields,
    });
    const again = await service.saveDraft({
      kind: "species",
      externalId: "gbif:2",
      source,
      fields: { ...speciesFields, taxonGroup: "Carnivora" },
    });
    expect(again.action).toBe("updated");
    const drafts = await service.listDrafts();
    expect(drafts).toHaveLength(1);
    expect(drafts[0]).toMatchObject({ taxonGroup: "Carnivora" });
  });

  it("rechaza campos que no cumplen el esquema del tipo", async () => {
    const { service } = setup();
    await expect(
      service.saveDraft({
        kind: "species",
        externalId: null,
        source,
        fields: { ...speciesFields, iucnStatus: "XX" },
      }),
    ).rejects.toThrow();
  });

  it("filtra por texto y por país solo en áreas naturales", async () => {
    const { service } = setup();
    const mx = await service.saveDraft({
      kind: "natural-area",
      externalId: null,
      source,
      fields: areaFields("Reserva del Jaguar", "MX"),
    });
    const es = await service.saveDraft({
      kind: "natural-area",
      externalId: null,
      source,
      fields: areaFields("Parque Costero", "ES"),
    });
    await service.publish(mx.id);
    await service.publish(es.id);

    const byText = await service.list({ kind: "natural-area", q: "jaguar", offset: 0, limit: 24 });
    expect(byText.entries.map((e) => e.id)).toEqual([mx.id]);

    const byCountry = await service.list({
      kind: "natural-area",
      country: "ES",
      offset: 0,
      limit: 24,
    });
    expect(byCountry.entries.map((e) => e.id)).toEqual([es.id]);

    const ignoredForSpecies = await service.list({
      kind: "natural-area",
      q: "",
      country: undefined,
      offset: 0,
      limit: 24,
    });
    expect(ignoredForSpecies.entries).toHaveLength(2);
  });

  it("indica si hay una página siguiente sin devolver la fila extra", async () => {
    const { service } = setup();
    for (let i = 0; i < 3; i += 1) {
      const { id } = await service.saveDraft({
        kind: "species",
        externalId: `gbif:${i}`,
        source,
        fields: { ...speciesFields, scientificName: `Especie ${i}` },
      });
      await service.publish(id);
    }
    const page = await service.list({ kind: "species", offset: 0, limit: 2 });
    expect(page.entries).toHaveLength(2);
    expect(page.hasMore).toBe(true);

    const last = await service.list({ kind: "species", offset: 2, limit: 2 });
    expect(last).toMatchObject({ hasMore: false });
    expect(last.entries).toHaveLength(1);
  });

  it("una ficha que no está publicada responde 404 en el detalle", async () => {
    const { service } = setup();
    const { id } = await service.saveDraft({
      kind: "species",
      externalId: null,
      source,
      fields: speciesFields,
    });
    await expect(service.getPublished("species", id)).rejects.toBeInstanceOf(AppError);
    await expect(service.publish("no-existe")).rejects.toMatchObject({ statusCode: 404 });
  });
});
