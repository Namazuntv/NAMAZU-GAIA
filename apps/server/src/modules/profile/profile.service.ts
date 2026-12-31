import bcrypt from "bcryptjs";
import type { UpdateProfileInput } from "@namazu/shared";
import { notFound, unauthorized } from "../../core/errors.js";
import type { UserPatch, UserRecord, UserRepository } from "../users/user.repository.js";
import type { PasswordResetRepository } from "../auth/password-reset.repository.js";
import type { SessionRepository } from "../auth/session.repository.js";

/**
 * Cada módulo que guarda datos del usuario (cálculos, retos…) se registra aquí.
 * Así exportar y borrar la cuenta cubre todo sin acoplar los módulos entre sí.
 */
export interface UserDataSource {
  name: string;
  exportFor(userId: string): Promise<unknown>;
  deleteFor(userId: string): Promise<void>;
}

export interface ProfileServiceDeps {
  users: UserRepository;
  sessions: SessionRepository;
  resets: PasswordResetRepository;
  dataSources: UserDataSource[];
  now?: () => Date;
}

export class ProfileService {
  constructor(private readonly deps: ProfileServiceDeps) {}

  async getProfile(userId: string): Promise<UserRecord> {
    const user = await this.deps.users.findById(userId);
    if (!user) throw notFound("Cuenta no encontrada");
    return user;
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserRecord> {
    const patch: UserPatch = {};
    if (input.name !== undefined) patch.name = input.name;
    if (input.countryCode !== undefined) patch.countryCode = input.countryCode;
    if (input.preferences !== undefined) patch.preferences = input.preferences;

    const updated = await this.deps.users.update(userId, patch);
    if (!updated) throw notFound("Cuenta no encontrada");
    return updated;
  }

  /** Exporta todos los datos del usuario en un objeto JSON (derecho de portabilidad). */
  async exportAccount(userId: string): Promise<Record<string, unknown>> {
    const user = await this.getProfile(userId);
    const data: Record<string, unknown> = {
      exportedAt: (this.deps.now?.() ?? new Date()).toISOString(),
      account: {
        name: user.name,
        email: user.email,
        countryCode: user.countryCode,
        preferences: user.preferences,
        createdAt: user.createdAt.toISOString(),
      },
    };
    for (const source of this.deps.dataSources) {
      data[source.name] = await source.exportFor(userId);
    }
    return data;
  }

  /** Borra la cuenta y todos sus datos. Exige la contraseña actual. */
  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.getProfile(userId);
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw unauthorized("Contraseña incorrecta");

    for (const source of this.deps.dataSources) {
      await source.deleteFor(userId);
    }
    await this.deps.sessions.deleteAllForUser(userId);
    await this.deps.resets.deleteAllForUser(userId);
    await this.deps.users.delete(userId);
  }
}
