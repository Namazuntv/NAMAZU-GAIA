import { Router } from "express";
import { airQualityQuerySchema } from "@namazu/shared";
import type { Container } from "../../container.js";

/** Lectura pública de calidad del aire. Las coordenadas se redondean antes de consultar la fuente. */
export function createAirQualityRouter(container: Container): Router {
  const { airQuality } = container;
  const router = Router();

  router.get("/", async (req, res) => {
    const query = airQualityQuerySchema.parse(req.query);
    res.json(await airQuality.latest({ lat: query.lat, lng: query.lng }));
  });

  return router;
}
