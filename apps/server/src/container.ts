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

export interface ContainerConfig {
  clientOrigin: string;
  jwtSecret: string;
  cookieSecure: boolean;
  rateLimitMax: number;
  rateLimitWindowMs?: number;
}

export interface Repositories {
  users: UserRepository;
  sessions: SessionRepository;
  resets: PasswordResetRepository;
  carbonFactors: FactorRepository;
  carbonEntries: CarbonEntryRepository;
  library: LibraryRepository;
}

export interface Container {
  auth: AuthService;
  profile: ProfileService;
  carbon: CarbonService;
  library: LibraryService;
  tokens: TokenService;
  authLimiter: RequestHandler;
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

  const profile = new ProfileService({
    users: repos.users,
    sessions: repos.sessions,
    resets: repos.resets,
    dataSources: [carbon.dataSource],
  });

  const authLimiter = rateLimit({
    windowMs: config.rateLimitWindowMs ?? 15 * 60 * 1000,
    limit: config.rateLimitMax,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(tooManyRequests());
    },
  });

  return {
    auth,
    profile,
    carbon,
    library,
    tokens,
    authLimiter,
    cookieSecure: config.cookieSecure,
  };
}
