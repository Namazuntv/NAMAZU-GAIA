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
import type { LibraryRecord, LibraryRepository } from "../modules/library/library.repository.js";
import { matchesSearch } from "../modules/library/library.search.js";
import type {
  ChallengeRecord,
  ChallengeRepository,
  CheckInRecord,
} from "../modules/challenges/challenge.repository.js";
import type { PlaceRepository } from "../modules/places/place.repository.js";
import type { AdminEventRecord } from "../modules/admin/admin-event.repository.js";
import type { Place } from "@namazu/shared";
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
  const libraries = new Map<string, LibraryRecord>();
  const challenges = new Map<string, { record: ChallengeRecord; active: boolean }>();
  const checkIns: Array<CheckInRecord & { userId: string }> = [];
  const places = new Map<string, Place>();
  const adminEvents: AdminEventRecord[] = [];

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

  const libraryRepo: LibraryRepository = {
    async upsertDraft(draft) {
      const existing =
        draft.externalId === null
          ? undefined
          : [...libraries.values()].find((r) => r.externalId === draft.externalId);
      if (existing) {
        if (existing.status === "publicado") return { id: existing.id, action: "kept" };
        libraries.set(existing.id, { ...existing, source: draft.source, fields: draft.fields });
        return { id: existing.id, action: "updated" };
      }
      const record: LibraryRecord = {
        id: randomUUID(),
        kind: draft.kind,
        status: "borrador",
        externalId: draft.externalId,
        source: draft.source,
        reviewedAt: null,
        fields: draft.fields,
      };
      libraries.set(record.id, record);
      return { id: record.id, action: "created" };
    },
    async listPublished(filter) {
      return [...libraries.values()]
        .filter((r) => r.kind === filter.kind && r.status === "publicado")
        .filter((r) => matchesSearch(r, filter.q, filter.country))
        .sort((a, b) => (b.reviewedAt ?? "").localeCompare(a.reviewedAt ?? ""))
        .slice(filter.offset, filter.offset + filter.limit);
    },
    async findPublished(kind, id) {
      const record = libraries.get(id);
      return record && record.kind === kind && record.status === "publicado" ? record : null;
    },
    async findById(id) {
      return libraries.get(id) ?? null;
    },
    async listDrafts() {
      return [...libraries.values()].filter((r) => r.status === "borrador");
    },
    async publish(id, reviewedAt) {
      const record = libraries.get(id);
      if (!record) return null;
      const published: LibraryRecord = { ...record, status: "publicado", reviewedAt };
      libraries.set(id, published);
      return published;
    },
    async listAllOfKind(kind) {
      return [...libraries.values()].filter((r) => r.kind === kind);
    },
    async updateFields(id, source, fields) {
      const record = libraries.get(id);
      if (!record) return null;
      const updated: LibraryRecord = { ...record, source, fields };
      libraries.set(id, updated);
      return updated;
    },
    async remove(id) {
      return libraries.delete(id);
    },
  };

  const challengeRepo: ChallengeRepository = {
    async upsertChallenge(definition) {
      const existing = [...challenges.values()].find((c) => c.record.key === definition.key);
      const id = existing?.record.id ?? randomUUID();
      challenges.set(id, { record: { id, ...definition }, active: true });
    },
    async listActive() {
      return [...challenges.values()].filter((c) => c.active).map((c) => c.record);
    },
    async findActive(id) {
      const entry = challenges.get(id);
      return entry?.active ? entry.record : null;
    },
    async listAll() {
      return [...challenges.values()].map(({ record, active }) => ({ ...record, active }));
    },
    async create(input) {
      if ([...challenges.values()].some((c) => c.record.key === input.key)) {
        throw conflict("Ya existe un reto con esa clave");
      }
      const { active, ...definition } = input;
      const record: ChallengeRecord = { id: randomUUID(), ...definition };
      challenges.set(record.id, { record, active });
      return { ...record, active };
    },
    async update(id, input) {
      const entry = challenges.get(id);
      if (!entry) return null;
      const { active, ...editable } = input;
      const record: ChallengeRecord = { ...entry.record, ...editable };
      challenges.set(id, { record, active });
      return { ...record, active };
    },
    async listCheckIns(userId) {
      return checkIns
        .filter((c) => c.userId === userId)
        .map(({ challengeId, date }) => ({ challengeId, date }));
    },
    async addCheckIn(userId, challengeId, date) {
      if (
        checkIns.some(
          (c) => c.userId === userId && c.challengeId === challengeId && c.date === date,
        )
      ) {
        return false;
      }
      checkIns.push({ userId, challengeId, date });
      return true;
    },
    async deleteCheckInsForUser(userId) {
      for (let i = checkIns.length - 1; i >= 0; i -= 1) {
        if (checkIns[i]?.userId === userId) checkIns.splice(i, 1);
      }
    },
  };

  const placeRepo: PlaceRepository = {
    async listPublished(limit) {
      return [...places.values()]
        .filter((p) => p.published)
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, limit);
    },
    async listAll() {
      return [...places.values()].sort((a, b) => a.name.localeCompare(b.name));
    },
    async create(input) {
      const place: Place = { id: randomUUID(), ...input };
      places.set(place.id, place);
      return place;
    },
    async update(id, input) {
      if (!places.has(id)) return null;
      const place: Place = { id, ...input };
      places.set(id, place);
      return place;
    },
    async remove(id) {
      return places.delete(id);
    },
  };

  return {
    repos: {
      places: placeRepo,
      users: userRepo,
      sessions: sessionRepo,
      resets: resetRepo,
      carbonFactors: factorRepo,
      carbonEntries: entryRepo,
      library: libraryRepo,
      challenges: challengeRepo,
      adminEvents: {
        async append(event: AdminEventRecord) {
          adminEvents.push(event);
        },
      },
    },
    stores: {
      users,
      sessions,
      resets,
      factors,
      entries,
      libraries,
      challenges,
      checkIns,
      places,
      adminEvents,
    },
  };
}

/** Correo que guarda los mensajes enviados para poder inspeccionarlos en las pruebas. */
export class CapturingMailer implements Mailer {
  readonly sent: MailMessage[] = [];

  async send(message: MailMessage): Promise<void> {
    this.sent.push(message);
  }
}
