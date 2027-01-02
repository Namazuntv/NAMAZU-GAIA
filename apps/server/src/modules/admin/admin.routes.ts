import { Router, type Request } from "express";
import {
  challengeAdminInputSchema,
  naturalAreaAdminInputSchema,
  placeFieldsSchema,
} from "@namazu/shared";
import { unauthorized } from "../../core/errors.js";
import { requireAuth } from "../../middlewares/auth.js";
import type { Container } from "../../container.js";
import type { AdminTargetType } from "./admin-event.repository.js";
import { requireAdmin } from "./admin.guard.js";

const idOf = (req: Request): string => String(req.params.id);

function actorOf(req: Request): string {
  if (!req.auth) throw unauthorized();
  return req.auth.sub;
}

/** Panel de administración: retos, lugares y fichas de área natural. Todo exige rol admin. */
export function createAdminRouter(container: Container): Router {
  const { tokens, users, challenges, places, library, adminAudit } = container;
  const router = Router();
  router.use(requireAuth(tokens), requireAdmin(users));

  /**
   * Registro de cada cambio, después de hacerlo. Si el registro falla, la petición responde error
   * aunque el cambio ya esté guardado: el fallo se ve en el log en lugar de perderse en silencio.
   */
  const audit = (req: Request, action: string, targetType: AdminTargetType, targetId: string) =>
    adminAudit.record({ actorId: actorOf(req), action, targetType, targetId });

  router.get("/challenges", async (_req, res) => {
    res.json({ challenges: await challenges.adminList() });
  });
  router.post("/challenges", async (req, res) => {
    const input = challengeAdminInputSchema.parse(req.body);
    const created = await challenges.adminCreate(input);
    await audit(req, "challenge.create", "challenge", created.id);
    res.status(201).json(created);
  });
  router.put("/challenges/:id", async (req, res) => {
    const input = challengeAdminInputSchema.parse(req.body);
    const updated = await challenges.adminUpdate(idOf(req), input);
    await audit(req, "challenge.update", "challenge", idOf(req));
    res.json(updated);
  });

  router.get("/places", async (_req, res) => {
    res.json({ places: await places.adminList() });
  });
  router.post("/places", async (req, res) => {
    const input = placeFieldsSchema.parse(req.body);
    const created = await places.adminCreate(input);
    await audit(req, "place.create", "place", created.id);
    res.status(201).json(created);
  });
  router.put("/places/:id", async (req, res) => {
    const input = placeFieldsSchema.parse(req.body);
    const updated = await places.adminUpdate(idOf(req), input);
    await audit(req, "place.update", "place", idOf(req));
    res.json(updated);
  });
  router.delete("/places/:id", async (req, res) => {
    await places.adminDelete(idOf(req));
    await audit(req, "place.delete", "place", idOf(req));
    res.status(204).end();
  });

  router.get("/natural-areas", async (_req, res) => {
    res.json({ areas: await library.adminListNaturalAreas() });
  });
  router.post("/natural-areas", async (req, res) => {
    const input = naturalAreaAdminInputSchema.parse(req.body);
    const created = await library.adminCreateNaturalArea(input);
    await audit(req, "natural-area.create", "natural-area", created.id);
    res.status(201).json(created);
  });
  router.put("/natural-areas/:id", async (req, res) => {
    const input = naturalAreaAdminInputSchema.parse(req.body);
    const updated = await library.adminUpdateNaturalArea(idOf(req), input);
    await audit(req, "natural-area.update", "natural-area", idOf(req));
    res.json(updated);
  });
  router.post("/natural-areas/:id/publish", async (req, res) => {
    const published = await library.adminPublishNaturalArea(idOf(req));
    await audit(req, "natural-area.publish", "natural-area", idOf(req));
    res.json(published);
  });
  router.delete("/natural-areas/:id", async (req, res) => {
    await library.adminDeleteNaturalArea(idOf(req));
    await audit(req, "natural-area.delete", "natural-area", idOf(req));
    res.status(204).end();
  });

  return router;
}
