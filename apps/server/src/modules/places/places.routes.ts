import { Router } from "express";
import type { Container } from "../../container.js";

/** Lugares publicados para el mapa. Lectura pública; el alta y la edición están en el panel. */
export function createPlacesRouter(container: Container): Router {
  const router = Router();

  router.get("/", async (_req, res) => {
    res.json({ places: await container.places.listPublished() });
  });

  return router;
}
