import { Router, type Request } from "express";
import {
  challengeAdminInputSchema,
  naturalAreaAdminInputSchema,
  placeFieldsSchema,
} from "@namazu/shared";
import { requireAuth } from "../../middlewares/auth.js";
import type { Container } from "../../container.js";
import { requireAdmin } from "./admin.guard.js";

const idOf = (req: Request): string => String(req.params.id);

/** Panel de administración: retos, lugares y fichas de área natural. Todo exige rol admin. */
export function createAdminRouter(container: Container): Router {
  const { tokens, users, challenges, places, library } = container;
  const router = Router();
  router.use(requireAuth(tokens), requireAdmin(users));

  router.get("/challenges", async (_req, res) => {
    res.json({ challenges: await challenges.adminList() });
  });
  router.post("/challenges", async (req, res) => {
    const input = challengeAdminInputSchema.parse(req.body);
    res.status(201).json(await challenges.adminCreate(input));
  });
  router.put("/challenges/:id", async (req, res) => {
    const input = challengeAdminInputSchema.parse(req.body);
    res.json(await challenges.adminUpdate(idOf(req), input));
  });

  router.get("/places", async (_req, res) => {
    res.json({ places: await places.adminList() });
  });
  router.post("/places", async (req, res) => {
    const input = placeFieldsSchema.parse(req.body);
    res.status(201).json(await places.adminCreate(input));
  });
  router.put("/places/:id", async (req, res) => {
    const input = placeFieldsSchema.parse(req.body);
    res.json(await places.adminUpdate(idOf(req), input));
  });
  router.delete("/places/:id", async (req, res) => {
    await places.adminDelete(idOf(req));
    res.status(204).end();
  });

  router.get("/natural-areas", async (_req, res) => {
    res.json({ areas: await library.adminListNaturalAreas() });
  });
  router.post("/natural-areas", async (req, res) => {
    const input = naturalAreaAdminInputSchema.parse(req.body);
    res.status(201).json(await library.adminCreateNaturalArea(input));
  });
  router.put("/natural-areas/:id", async (req, res) => {
    const input = naturalAreaAdminInputSchema.parse(req.body);
    res.json(await library.adminUpdateNaturalArea(idOf(req), input));
  });
  router.post("/natural-areas/:id/publish", async (req, res) => {
    res.json(await library.adminPublishNaturalArea(idOf(req)));
  });
  router.delete("/natural-areas/:id", async (req, res) => {
    await library.adminDeleteNaturalArea(idOf(req));
    res.status(204).end();
  });

  return router;
}
