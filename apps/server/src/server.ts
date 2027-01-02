import { createApp } from "./app.js";
import { loadEnv } from "./config/env.js";
import { createContainer } from "./container.js";
import { connectDatabase } from "./db.js";
import { logger } from "./core/logger.js";
import { initMonitoring } from "./core/monitoring.js";
import { LogMailer, ResendMailer, type Mailer } from "./core/mailer.js";
import { mongoCarbonEntryRepository } from "./modules/carbon/entry.repository.js";
import { mongoFactorRepository } from "./modules/carbon/factor.repository.js";
import { mongoLibraryRepository } from "./modules/library/library.repository.js";
import { mongoChallengeRepository } from "./modules/challenges/challenge.repository.js";
import { mongoPlaceRepository } from "./modules/places/place.repository.js";
import { seedChallenges } from "./modules/challenges/challenge.seed.js";
import { loadSeed, toFactorRecords } from "./modules/carbon/seed.js";
import { mongoPasswordResetRepository } from "./modules/auth/password-reset.repository.js";
import { mongoSessionRepository } from "./modules/auth/session.repository.js";
import { mongoUserRepository } from "./modules/users/user.repository.js";
import { mongoAdminEventRepository } from "./modules/admin/admin-event.repository.js";

async function main(): Promise<void> {
  const env = loadEnv();
  initMonitoring({ dsn: env.SENTRY_DSN, environment: env.NODE_ENV });
  await connectDatabase(env.MONGODB_URI);

  // Los factores de emisión se cargan desde el JSON versionado en cada arranque (idempotente).
  const seed = loadSeed();
  await mongoFactorRepository.upsertMany(toFactorRecords(seed));
  logger.info({ factors: seed.factors.length }, "Factores de emisión cargados");

  await seedChallenges(mongoChallengeRepository);

  const mailer: Mailer = env.RESEND_API_KEY
    ? new ResendMailer(env.RESEND_API_KEY, env.MAIL_FROM)
    : new LogMailer(env.NODE_ENV !== "production");

  const container = createContainer(
    {
      clientOrigin: env.CLIENT_ORIGIN,
      jwtSecret: env.JWT_SECRET,
      cookieSecure: env.NODE_ENV === "production",
      rateLimitMax: env.RATE_LIMIT_MAX,
      apiRateLimitMax: env.API_RATE_LIMIT_MAX,
    },
    {
      users: mongoUserRepository,
      sessions: mongoSessionRepository,
      resets: mongoPasswordResetRepository,
      carbonFactors: mongoFactorRepository,
      carbonEntries: mongoCarbonEntryRepository,
      library: mongoLibraryRepository,
      challenges: mongoChallengeRepository,
      places: mongoPlaceRepository,
      adminEvents: mongoAdminEventRepository,
    },
    mailer,
    seed,
  );

  const app = createApp({
    clientOrigin: env.CLIENT_ORIGIN,
    container,
    trustProxy: env.TRUST_PROXY,
  });
  app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, "API escuchando");
  });
}

main().catch((err: unknown) => {
  logger.fatal({ err }, "No se pudo arrancar el servidor");
  process.exit(1);
});
