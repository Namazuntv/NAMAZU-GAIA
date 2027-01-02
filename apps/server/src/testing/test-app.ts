import { createApp } from "../app.js";
import { createContainer } from "../container.js";
import { loadSeed, toFactorRecords } from "../modules/carbon/seed.js";
import { createInMemoryRepos, CapturingMailer } from "./in-memory.js";

export const TEST_CLIENT_ORIGIN = "http://localhost:5173";
export const TEST_JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";

/** App completa con repositorios en memoria, factores reales del JSON y correo capturado. */
export function createTestApp(options: { rateLimitMax?: number; apiRateLimitMax?: number } = {}) {
  const seed = loadSeed();
  const { repos, stores } = createInMemoryRepos({ factors: toFactorRecords(seed) });
  const mailer = new CapturingMailer();
  const container = createContainer(
    {
      clientOrigin: TEST_CLIENT_ORIGIN,
      jwtSecret: TEST_JWT_SECRET,
      cookieSecure: false,
      rateLimitMax: options.rateLimitMax ?? 1000,
      apiRateLimitMax: options.apiRateLimitMax ?? 1000,
    },
    repos,
    mailer,
    seed,
  );
  const app = createApp({ clientOrigin: TEST_CLIENT_ORIGIN, container });
  return { app, container, mailer, stores, seed, repos };
}
