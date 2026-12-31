import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import type { Env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/error-handler.js";
import { healthRouter } from "./modules/health/health.routes.js";

export interface AppOptions {
  clientOrigin: string;
}

/** Crea la app de Express sin arrancar el servidor. Así se prueba con Supertest. */
export function createApp(options: Pick<Env, "CLIENT_ORIGIN"> | AppOptions) {
  const clientOrigin = "clientOrigin" in options ? options.clientOrigin : options.CLIENT_ORIGIN;
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: clientOrigin, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  app.use("/api", healthRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
