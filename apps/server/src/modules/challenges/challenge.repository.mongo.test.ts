import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mongoChallengeRepository } from "./challenge.repository.js";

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

const definition = (key: string, es: string) => ({
  key,
  title: { es, en: es },
  description: { es: "d", en: "d" },
  category: "waste" as const,
  targetDays: 3,
  points: 10,
});

describe("repositorio de retos en Mongo", () => {
  it("el catálogo se actualiza por clave sin duplicar", async () => {
    await mongoChallengeRepository.upsertChallenge(definition("test-composta", "Original"));
    await mongoChallengeRepository.upsertChallenge(definition("test-composta", "Revisado"));

    const matches = (await mongoChallengeRepository.listActive()).filter(
      (c) => c.key === "test-composta",
    );
    expect(matches).toHaveLength(1);
    expect(matches[0]?.title.es).toBe("Revisado");
  });

  it("busca un reto activo por identificador y responde null si el formato no es válido", async () => {
    await mongoChallengeRepository.upsertChallenge(definition("test-papel", "Papel"));
    const found = (await mongoChallengeRepository.listActive()).find((c) => c.key === "test-papel");
    expect(found).toBeDefined();
    expect(await mongoChallengeRepository.findActive(found!.id)).toMatchObject({
      key: "test-papel",
    });
    expect(await mongoChallengeRepository.findActive("no-es-un-objectid")).toBeNull();
  });

  it("guarda cada día una sola vez por persona y reto, y borra solo los de una persona", async () => {
    const challengeId = "64b000000000000000000001";
    expect(await mongoChallengeRepository.addCheckIn("alice", challengeId, "2026-06-10")).toBe(
      true,
    );
    // El índice único impide contar dos veces el mismo día, aunque llegue una segunda petición.
    expect(await mongoChallengeRepository.addCheckIn("alice", challengeId, "2026-06-10")).toBe(
      false,
    );
    await mongoChallengeRepository.addCheckIn("alice", challengeId, "2026-06-11");
    await mongoChallengeRepository.addCheckIn("bob", challengeId, "2026-06-10");

    const alice = await mongoChallengeRepository.listCheckIns("alice");
    expect(alice.map((c) => c.date).sort()).toEqual(["2026-06-10", "2026-06-11"]);

    await mongoChallengeRepository.deleteCheckInsForUser("alice");
    expect(await mongoChallengeRepository.listCheckIns("alice")).toEqual([]);
    expect(await mongoChallengeRepository.listCheckIns("bob")).toHaveLength(1);
  });
});
