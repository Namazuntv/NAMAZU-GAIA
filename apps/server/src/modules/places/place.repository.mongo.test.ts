import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PlaceFields } from "@namazu/shared";
import { mongoPlaceRepository } from "./place.repository.js";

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

const fields = (name: string, published: boolean): PlaceFields => ({
  name,
  category: "recycling",
  address: "Calle de prueba 1",
  location: { lat: 19.43, lng: -99.13 },
  source: { name: "Fuente", url: "https://example.org/p", license: "CC0" },
  published,
});

describe("repositorio de lugares en Mongo", () => {
  it("crea el índice geoespacial y devuelve la ubicación como lat/lng", async () => {
    const indexes = await mongoose.connection.collection("ecoplaces").indexes();
    expect(indexes.some((i) => i.key && "location" in i.key && i.key.location === "2dsphere")).toBe(
      true,
    );

    const created = await mongoPlaceRepository.create(fields("Contenedor de prueba", true));
    expect(created.location).toEqual({ lat: 19.43, lng: -99.13 });
  });

  it("lista solo los publicados, ordenados por nombre", async () => {
    await mongoPlaceRepository.create(fields("Bravo", true));
    await mongoPlaceRepository.create(fields("Alfa", false));

    const published = await mongoPlaceRepository.listPublished(500);
    const names = published.map((p) => p.name);
    expect(names).not.toContain("Alfa");
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));

    const all = await mongoPlaceRepository.listAll();
    expect(all.map((p) => p.name)).toContain("Alfa");
  });

  it("actualiza y borra; un identificador no válido no encuentra nada", async () => {
    const created = await mongoPlaceRepository.create(fields("Editable", false));
    const updated = await mongoPlaceRepository.update(created.id, {
      ...fields("Editable renombrado", true),
      location: { lat: -33.45, lng: -70.66 },
    });
    expect(updated).toMatchObject({
      name: "Editable renombrado",
      published: true,
      location: { lat: -33.45, lng: -70.66 },
    });

    expect(await mongoPlaceRepository.update("no-es-id", fields("x", true))).toBeNull();
    expect(await mongoPlaceRepository.remove(created.id)).toBe(true);
    expect(await mongoPlaceRepository.remove(created.id)).toBe(false);
    expect(await mongoPlaceRepository.remove("no-es-id")).toBe(false);
  });
});
