/* Dobles de prueba: implementan interfaces asíncronas sin I/O real. */
/* eslint-disable @typescript-eslint/require-await */
import { randomUUID } from "node:crypto";
import { conflict } from "../core/errors.js";
import type { Mailer, MailMessage } from "../core/mailer.js";
import type {
  PasswordResetRepository,
  PasswordResetRecord,
} from "../modules/auth/password-reset.repository.js";
import type { SessionRecord, SessionRepository } from "../modules/auth/session.repository.js";
import type {
  CarbonEntryRepository,
  NewCarbonEntry,
  StoredCarbonEntry,
} from "../modules/carbon/entry.repository.js";
import type { FactorRepository } from "../modules/carbon/factor.repository.js";
import type { FactorRecord } from "../modules/carbon/seed.js";
import type {
  NewUser,
  UserPatch,
  UserRecord,
  UserRepository,
} from "../modules/users/user.repository.js";

/** Repositorios en memoria para pruebas de servicios y rutas, sin base de datos. */
export function createInMemoryRepos(initial: { factors?: FactorRecord[] } = {}) {
  const users = new Map<string, UserRecord>();
  const sessions = new Map<string, SessionRecord>();
  const resets = new Map<string, PasswordResetRecord>();
  const factors = new Map<string, FactorRecord>();
  const entries = new Map<string, StoredCarbonEntry>();

  const factorKey = (r: FactorRecord) => `${r.id}|${r.country}|${r.sourceYear}`;
  for (const record of initial.factors ?? []) factors.set(factorKey(record), record);

  const userRepo: UserRepository = {
    async findById(id) {
      return users.get(id) ?? null;
    },
    async findByEmail(email) {
      return [...users.values()].find((u) => u.email === email) ?? null;
    },
    async create(input: NewUser) {
      if ([...users.values()].some((u) => u.email === input.email)) {
        throw conflict("Ya existe una cuenta con ese correo");
      }
      const now = new Date();
      const user: UserRecord = { id: randomUUID(), ...input, createdAt: now, updatedAt: now };
      users.set(user.id, user);
      return user;
    },
    async update(id, patch: UserPatch) {
      const user = users.get(id);
      if (!user) return null;
      const updated: UserRecord = {
        ...user,
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.countryCode !== undefined ? { countryCode: patch.countryCode } : {}),
        preferences: { ...user.preferences, ...patch.preferences },
        updatedAt: new Date(),
      };
      users.set(id, updated);
      return updated;
    },
    async updatePasswordHash(id, passwordHash) {
      const user = users.get(id);
      if (user) users.set(id, { ...user, passwordHash });
    },
    async delete(id) {
      users.delete(id);
    },
  };

  const sessionRepo: SessionRepository = {
    async create(input) {
      const record: SessionRecord = { id: randomUUID(), ...input, revokedAt: null };
      sessions.set(record.id, record);
      return record;
    },
    async findByHash(tokenHash) {
      return [...sessions.values()].find((s) => s.tokenHash === tokenHash) ?? null;
    },
    async revokeIfActive(id) {
      const s = sessions.get(id);
      if (!s || s.revokedAt) return false;
      sessions.set(id, { ...s, revokedAt: new Date() });
      return true;
    },
    async revokeFamily(familyId) {
      for (const [id, s] of sessions) {
        if (s.familyId === familyId && !s.revokedAt)
          sessions.set(id, { ...s, revokedAt: new Date() });
      }
    },
    async revokeAllForUser(userId) {
      for (const [id, s] of sessions) {
        if (s.userId === userId && !s.revokedAt) sessions.set(id, { ...s, revokedAt: new Date() });
      }
    },
    async deleteAllForUser(userId) {
      for (const [id, s] of sessions) if (s.userId === userId) sessions.delete(id);
    },
  };

  const resetRepo: PasswordResetRepository = {
    async create(input) {
      resets.set(randomUUID(), { id: randomUUID(), ...input, usedAt: null });
    },
    async findByHash(tokenHash) {
      return [...resets.values()].find((r) => r.tokenHash === tokenHash) ?? null;
    },
    async markUsedIfUnused(id) {
      const r = [...resets.values()].find((x) => x.id === id);
      if (!r || r.usedAt) return false;
      r.usedAt = new Date();
      return true;
    },
    async deleteAllForUser(userId) {
      for (const [key, r] of resets) if (r.userId === userId) resets.delete(key);
    },
  };

  const factorRepo: FactorRepository = {
    async upsertMany(records) {
      for (const r of records) factors.set(factorKey(r), r);
    },
    async findAll() {
      return [...factors.values()];
    },
  };

  const entryRepo: CarbonEntryRepository = {
    async create(input: NewCarbonEntry) {
      const stored: StoredCarbonEntry = {
        id: randomUUID(),
        userId: input.userId,
        period: input.period,
        createdAt: new Date().toISOString(),
        countryCode: input.countryCode,
        totalKgCo2e: input.totalKgCo2e,
        byCategory: input.byCategory,
        lines: input.lines,
      };
      entries.set(stored.id, stored);
      return stored;
    },
    async listByUser(userId, limit) {
      return [...entries.values()]
        .filter((e) => e.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    },
    async deleteForUser(userId, id) {
      const entry = entries.get(id);
      if (!entry || entry.userId !== userId) return false;
      entries.delete(id);
      return true;
    },
    async deleteAllForUser(userId) {
      for (const [id, e] of entries) if (e.userId === userId) entries.delete(id);
    },
  };

  return {
    repos: {
      users: userRepo,
      sessions: sessionRepo,
      resets: resetRepo,
      carbonFactors: factorRepo,
      carbonEntries: entryRepo,
    },
    stores: { users, sessions, resets, factors, entries },
  };
}

/** Correo que guarda los mensajes enviados para poder inspeccionarlos en las pruebas. */
export class CapturingMailer implements Mailer {
  readonly sent: MailMessage[] = [];

  async send(message: MailMessage): Promise<void> {
    this.sent.push(message);
  }
}
