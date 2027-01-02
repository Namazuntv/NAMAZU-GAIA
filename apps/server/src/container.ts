import type { RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { tooManyRequests } from "./core/errors.js";
import type { Mailer } from "./core/mailer.js";
import { AuthService } from "./modules/auth/auth.service.js";
import type { PasswordResetRepository } from "./modules/auth/password-reset.repository.js";
import type { SessionRepository } from "./modules/auth/session.repository.js";
import { TokenService } from "./modules/auth/token.service.js";
import { ProfileService } from "./modules/profile/profile.service.js";
import type { UserRepository } from "./modules/users/user.repository.js";
import { CarbonService } from "./modules/carbon/carbon.service.js";
import type { CarbonEntryRepository } from "./modules/carbon/entry.repository.js";
import type { FactorRepository } from "./modules/carbon/factor.repository.js";
import type { SeedData } from "./modules/carbon/seed.js";
import { LibraryService } from "./modules/library/library.service.js";
import type { LibraryRepository } from "./modules/library/library.repository.js";
import { ChallengeService } from "./modules/challenges/challenge.service.js";
import type { ChallengeRepository } from "./modules/challenges/challenge.repository.js";
import { PlaceService } from "./modules/places/place.service.js";
import type { PlaceRepository } from "./modules/places/place.repository.js";
import type { AdminEventRepository } from "./modules/admin/admin-event.repository.js";
import { AdminAuditService } from "./modules/admin/admin-audit.service.js";
import {
  AirQualityService,
  unconfiguredAirQualitySource,
  type AirQualitySource,
} from "./modules/air-quality/air-quality.service.js";

export interface ContainerConfig {
  clientOrigin: string;
  jwtSecret: string;
  cookieSecure: boolean;
  rateLimitMax: number;
  rateLimitWindowMs?: number;
  /** Máximo de peticiones por IP y ventana para toda la API (además del límite de intentos de sesión). */
  apiRateLimitMax?: number;
  /** Fuente de calidad del aire. Sin valor, la calidad del aire responde como no disponible. */
  airQualitySource?: AirQualitySource;
}

export interface Repositories {
  users: UserRepository;
  sessions: SessionRepository;
  resets: PasswordResetRepository;
  carbonFactors: FactorRepository;
  carbonEntries: CarbonEntryRepository;
  library: LibraryRepository;
  challenges: ChallengeRepository;
  places: PlaceRepository;
  adminEvents: AdminEventRepository;
}

export interface Container {
  auth: AuthService;
  profile: ProfileService;
  carbon: CarbonService;
  library: LibraryService;
  challenges: ChallengeService;
  airQuality: AirQualityService;
  places: PlaceService;
  adminAudit: AdminAuditService;
  users: UserRepository;
  tokens: TokenService;
  authLimiter: RequestHandler;
  apiLimiter: RequestHandler;
  cookieSecure: boolean;
}

/** Ensambla los servicios. Las pruebas pasan repositorios en memoria; producción pasa los de Mongo. */
export function createContainer(
  config: ContainerConfig,
  repos: Repositories,
  mailer: Mailer,
  seed: SeedData,
): Container {
  const tokens = new TokenService(config.jwtSecret);

  const auth = new AuthService({
    users: repos.users,
    sessions: repos.sessions,
    resets: repos.resets,
    tokens,
    mailer,
    clientOrigin: config.clientOrigin,
  });

  const carbon = new CarbonService({
    factors: repos.carbonFactors,
    entries: repos.carbonEntries,
    users: repos.users,
    seed,
  });

  const library = new LibraryService(repos.library);

  const challenges = new ChallengeService({ challenges: repos.challenges });

  const airQuality = new AirQualityService(config.airQualitySource ?? unconfiguredAirQualitySource);

  const places = new PlaceService(repos.places);

  const adminAudit = new AdminAuditService(repos.adminEvents);

  const profile = new ProfileService({
    users: repos.users,
    sessions: repos.sessions,
    resets: repos.resets,
    dataSources: [carbon.dataSource, challenges.dataSource],
  });

  const windowMs = config.rateLimitWindowMs ?? 15 * 60 * 1000;
  const limiter = (limit: number): RequestHandler =>
    rateLimit({
      windowMs,
      limit,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      handler: (_req, _res, next) => {
        next(tooManyRequests());
      },
    });
  const authLimiter = limiter(config.rateLimitMax);
  const apiLimiter = limiter(config.apiRateLimitMax ?? 300);

  return {
    auth,
    profile,
    carbon,
    library,
    challenges,
    airQuality,
    places,
    adminAudit,
    users: repos.users,
    tokens,
    authLimiter,
    apiLimiter,
    cookieSecure: config.cookieSecure,
  };
}
