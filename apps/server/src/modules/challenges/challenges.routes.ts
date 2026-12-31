import { Router, type Request } from "express";
import { unauthorized } from "../../core/errors.js";
import { optionalAuth, requireAuth } from "../../middlewares/auth.js";
import type { Container } from "../../container.js";

function userIdOf(req: Request): string {
  if (!req.auth) throw unauthorized();
  return req.auth.sub;
}

/** Catálogo público con progreso opcional; resumen y registro diario requieren sesión. */
export function createChallengesRouter(container: Container): Router {
  const { challenges, tokens } = container;
  const router = Router();
  const auth = requireAuth(tokens);
  const maybeAuth = optionalAuth(tokens);

  router.get("/", maybeAuth, async (req, res) => {
    res.json({ challenges: await challenges.list(req.auth?.sub) });
  });

  router.get("/summary", auth, async (req, res) => {
    res.json(await challenges.summary(userIdOf(req)));
  });

  router.post("/:id/checkins", auth, async (req, res) => {
    res.json(await challenges.checkIn(userIdOf(req), String(req.params.id)));
  });

  return router;
}
