import { createApp } from "../app.js";
import { createContainer } from "../container.js";
import { createInMemoryRepos, CapturingMailer } from "./in-memory.js";

export const TEST_CLIENT_ORIGIN = "http://localhost:5173";
export const TEST_JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";

/** App completa con repositorios en memoria y correo capturado, lista para Supertest. */
export function createTestApp(options: { rateLimitMax?: number } = {}) {
  const { repos, stores } = createInMemoryRepos();
  const mailer = new CapturingMailer();
  const container = createContainer(
    {
      clientOrigin: TEST_CLIENT_ORIGIN,
      jwtSecret: TEST_JWT_SECRET,
      cookieSecure: false,
      rateLimitMax: options.rateLimitMax ?? 1000,
    },
    repos,
    mailer,
  );
  const app = createApp({ clientOrigin: TEST_CLIENT_ORIGIN, container });
  return { app, container, mailer, stores };
}
