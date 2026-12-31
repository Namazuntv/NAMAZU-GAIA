import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import type { Container } from "./container.js";
import { errorHandler, notFoundHandler } from "./middlewares/error-handler.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { createAuthRouter } from "./modules/auth/auth.routes.js";
import { createProfileRouter } from "./modules/profile/profile.routes.js";
import { createCarbonRouter } from "./modules/carbon/carbon.routes.js";
import { createLibraryRouter } from "./modules/library/library.routes.js";

export interface AppOptions {
  clientOrigin: string;
  container: Container;
}

/** Crea la app de Express sin arrancar el servidor. Así se prueba con Supertest. */
export function createApp({ clientOrigin, container }: AppOptions) {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: clientOrigin, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  app.use("/api", healthRouter);
  app.use("/api/auth", createAuthRouter(container));
  app.use("/api/profile", createProfileRouter(container));
  app.use("/api/carbon", createCarbonRouter(container));
  app.use("/api/library", createLibraryRouter(container));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
