import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mongoAdminEventRepository, type AdminTargetType } from "./admin-event.repository.js";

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

describe("registro de acciones del panel en Mongo", () => {
  it("guarda cada acción con su autor, su objetivo y su fecha", async () => {
    const at = new Date("2027-01-01T10:00:00Z");
    await mongoAdminEventRepository.append({
      actorId: "usuario-1",
      action: "place.create",
      targetType: "place",
      targetId: "lugar-1",
      at,
    });

    const docs = await mongoose.connection.collection("adminevents").find({}).toArray();
    expect(docs).toEqual([
      expect.objectContaining({
        actorId: "usuario-1",
        action: "place.create",
        targetType: "place",
        targetId: "lugar-1",
        at,
      }),
    ]);
  });

  it("rechaza un tipo de objetivo que no está en la lista", async () => {
    await expect(
      mongoAdminEventRepository.append({
        actorId: "usuario-1",
        action: "otra.accion",
        targetType: "otro" as unknown as AdminTargetType,
        targetId: "x",
        at: new Date(),
      }),
    ).rejects.toThrow();
  });
});
