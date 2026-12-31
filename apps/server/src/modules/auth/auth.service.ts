import bcrypt from "bcryptjs";
import { DEFAULT_LOCALE, type Locale, type RegisterInput } from "@namazu/shared";
import { randomToken, sha256 } from "../../core/crypto.js";
import { badRequest, unauthorized } from "../../core/errors.js";
import { logger } from "../../core/logger.js";
import { passwordResetMessage } from "../../core/mail-templates.js";
import type { Mailer } from "../../core/mailer.js";
import type { UserRecord, UserRepository } from "../users/user.repository.js";
import type { PasswordResetRepository } from "./password-reset.repository.js";
import type { SessionRepository } from "./session.repository.js";
import type { TokenService } from "./token.service.js";

/** Coste de bcrypt (ADR 0006). Equilibrio entre seguridad y tiempo de respuesta. */
export const BCRYPT_COST = 12;
export const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const RESET_TTL_MS = 60 * 60 * 1000;

export interface AuthServiceDeps {
  users: UserRepository;
  sessions: SessionRepository;
  resets: PasswordResetRepository;
  tokens: TokenService;
  mailer: Mailer;
  clientOrigin: string;
  now?: () => Date;
}

export interface IssuedSession {
  user: UserRecord;
  accessToken: string;
  refreshToken: string;
}

/** Hash ficticio para igualar el tiempo de respuesta cuando el correo no existe. */
let dummyHash: Promise<string> | undefined;
function getDummyHash(): Promise<string> {
  dummyHash ??= bcrypt.hash("namazu-dummy-password", BCRYPT_COST);
  return dummyHash;
}

export class AuthService {
  private readonly now: () => Date;

  constructor(private readonly deps: AuthServiceDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  async register(input: RegisterInput): Promise<IssuedSession> {
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);
    const user = await this.deps.users.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: "user",
      countryCode: null,
      preferences: { locale: DEFAULT_LOCALE, theme: "light" },
    });
    return this.startSession(user);
  }

  async login(email: string, password: string): Promise<IssuedSession> {
    const user = await this.deps.users.findByEmail(email);
    const hash = user?.passwordHash ?? (await getDummyHash());
    const valid = await bcrypt.compare(password, hash);
    if (!user || !valid) {
      throw unauthorized("Correo o contraseña incorrectos");
    }
    return this.startSession(user);
  }

  /** Rota el refresh token. Si se reutiliza uno ya rotado, se revoca toda la familia. */
  async refresh(refreshToken: string): Promise<IssuedSession> {
    const current = await this.deps.sessions.findByHash(sha256(refreshToken));
    if (!current) throw unauthorized("Sesión no válida");

    if (current.revokedAt) {
      await this.deps.sessions.revokeFamily(current.familyId);
      logger.warn(
        { familyId: current.familyId },
        "Reutilización de refresh token: familia revocada",
      );
      throw unauthorized("Sesión no válida");
    }
    if (current.expiresAt <= this.now()) throw unauthorized("Sesión caducada");

    const user = await this.deps.users.findById(current.userId);
    if (!user) throw unauthorized("Sesión no válida");

    const nextToken = randomToken();
    await this.deps.sessions.create({
      userId: current.userId,
      familyId: current.familyId,
      tokenHash: sha256(nextToken),
      expiresAt: current.expiresAt,
    });

    const rotated = await this.deps.sessions.revokeIfActive(current.id);
    if (!rotated) {
      // Otra petición concurrente ya usó este token: tratar como reutilización.
      await this.deps.sessions.revokeFamily(current.familyId);
      throw unauthorized("Sesión no válida");
    }

    return { user, accessToken: this.issueAccess(user), refreshToken: nextToken };
  }

  async logout(refreshToken: string): Promise<void> {
    const record = await this.deps.sessions.findByHash(sha256(refreshToken));
    if (record) await this.deps.sessions.revokeFamily(record.familyId);
  }

  /**
   * Envía un enlace de recuperación si la cuenta existe.
   * Siempre responde igual para no revelar qué correos están registrados.
   */
  async requestPasswordReset(email: string): Promise<void> {
    const user = await this.deps.users.findByEmail(email);
    if (!user) return;

    const token = randomToken();
    await this.deps.resets.create({
      userId: user.id,
      tokenHash: sha256(token),
      expiresAt: new Date(this.now().getTime() + RESET_TTL_MS),
    });

    const link = `${this.deps.clientOrigin}/restablecer?token=${encodeURIComponent(token)}`;
    const locale: Locale = user.preferences.locale;
    try {
      await this.deps.mailer.send(passwordResetMessage(user.email, locale, link));
    } catch (err) {
      logger.error({ err }, "No se pudo enviar el correo de recuperación");
    }
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const invalid = () => badRequest("El enlace no es válido o ha caducado");
    const record = await this.deps.resets.findByHash(sha256(token));
    if (!record || record.usedAt || record.expiresAt <= this.now()) throw invalid();

    const consumed = await this.deps.resets.markUsedIfUnused(record.id);
    if (!consumed) throw invalid();

    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    await this.deps.users.updatePasswordHash(record.userId, passwordHash);
    await this.deps.sessions.revokeAllForUser(record.userId);
    await this.deps.resets.deleteAllForUser(record.userId);
  }

  private async startSession(user: UserRecord): Promise<IssuedSession> {
    const refreshToken = randomToken();
    await this.deps.sessions.create({
      userId: user.id,
      familyId: randomToken(16),
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(this.now().getTime() + REFRESH_TTL_MS),
    });
    return { user, accessToken: this.issueAccess(user), refreshToken };
  }

  private issueAccess(user: UserRecord): string {
    return this.deps.tokens.signAccess({ sub: user.id, role: user.role });
  }
}
