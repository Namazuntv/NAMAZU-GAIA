import { Router } from "express";
import { libraryKindSchema, libraryListQuerySchema } from "@namazu/shared";
import type { Container } from "../../container.js";

/** Biblioteca pública de solo lectura: únicamente fichas revisadas y publicadas. */
export function createLibraryRouter(container: Container): Router {
  const { library } = container;
  const router = Router();

  router.get("/", async (req, res) => {
    const query = libraryListQuerySchema.parse(req.query);
    res.json(await library.list(query));
  });

  router.get("/:kind/:id", async (req, res) => {
    const kind = libraryKindSchema.parse(req.params.kind);
    res.json(await library.getPublished(kind, String(req.params.id)));
  });

  return router;
}
