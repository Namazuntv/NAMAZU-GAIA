import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppError } from "../../core/errors.js";
import { mongoPasswordResetRepository } from "../auth/password-reset.repository.js";
import { mongoSessionRepository } from "../auth/session.repository.js";
import { mongoUserRepository } from "./user.repository.js";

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

const base = {
  name: "Luis",
  email: "luis@example.com",
  passwordHash: "$2a$12$hash",
  role: "user" as const,
  countryCode: null,
  preferences: { locale: "es" as const, theme: "light" as const },
};

describe("mongoUserRepository", () => {
  it("crea y busca por correo", async () => {
    const created = await mongoUserRepository.create(base);
    const found = await mongoUserRepository.findByEmail(base.email);
    expect(found?.id).toBe(created.id);
    expect(found?.preferences.locale).toBe("es");
  });

  it("convierte un correo duplicado en 409", async () => {
    const err = await mongoUserRepository.create({ ...base, email: base.email }).then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).statusCode).toBe(409);
  });

  it("actualiza solo los campos enviados", async () => {
    const created = await mongoUserRepository.create({ ...base, email: "pat@example.com" });
    const updated = await mongoUserRepository.update(created.id, {
      countryCode: "ES",
      preferences: { theme: "dark" },
    });
    expect(updated?.countryCode).toBe("ES");
    expect(updated?.preferences).toEqual({ locale: "es", theme: "dark" });
    expect(updated?.name).toBe("Luis");
  });

  it("devuelve null para un id inválido", async () => {
    expect(await mongoUserRepository.findById("no-es-un-objectid")).toBeNull();
  });
});

describe("repositorios de sesiones y recuperación", () => {
  it("revokeIfActive solo funciona una vez", async () => {
    const user = await mongoUserRepository.create({ ...base, email: "rev@example.com" });
    const session = await mongoSessionRepository.create({
      userId: user.id,
      familyId: "fam-1",
      tokenHash: "hash-1",
      expiresAt: new Date(Date.now() + 60_000),
    });
    expect(await mongoSessionRepository.revokeIfActive(session.id)).toBe(true);
    expect(await mongoSessionRepository.revokeIfActive(session.id)).toBe(false);
  });

  it("markUsedIfUnused solo marca una vez", async () => {
    const user = await mongoUserRepository.create({ ...base, email: "reset@example.com" });
    await mongoPasswordResetRepository.create({
      userId: user.id,
      tokenHash: "reset-hash-1",
      expiresAt: new Date(Date.now() + 60_000),
    });
    const record = await mongoPasswordResetRepository.findByHash("reset-hash-1");
    expect(record).not.toBeNull();
    expect(await mongoPasswordResetRepository.markUsedIfUnused(record?.id ?? "")).toBe(true);
    expect(await mongoPasswordResetRepository.markUsedIfUnused(record?.id ?? "")).toBe(false);
  });
});
