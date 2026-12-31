import { Router } from "express";
import type { HealthResponse } from "@namazu/shared";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  const body: HealthResponse = {
    status: "ok",
    service: "namazu-gaia-server",
    version: "0.1.0",
    timestamp: new Date().toISOString(),
  };
  res.json(body);
});
