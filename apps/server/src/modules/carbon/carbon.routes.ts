import { Router, type Request } from "express";
import { carbonInputSchema } from "@namazu/shared";
import { unauthorized } from "../../core/errors.js";
import { optionalAuth, requireAuth } from "../../middlewares/auth.js";
import type { Container } from "../../container.js";

function userIdOf(req: Request): string {
  if (!req.auth) throw unauthorized();
  return req.auth.sub;
}

export function createCarbonRouter(container: Container): Router {
  const { carbon, tokens } = container;
  const router = Router();
  const auth = requireAuth(tokens);
  const maybeAuth = optionalAuth(tokens);

  /** Catálogo público: campos, países con datos y fuentes con su licencia. */
  router.get("/catalog", async (_req, res) => {
    res.json(await carbon.getCatalog());
  });

  /** Cálculo sin guardar. Usa el país del perfil si hay sesión. */
  router.post("/calculate", maybeAuth, async (req, res) => {
    const input = carbonInputSchema.parse(req.body);
    res.json(await carbon.calculate(input, req.auth?.sub));
  });

  router.post("/entries", auth, async (req, res) => {
    const input = carbonInputSchema.parse(req.body);
    const entry = await carbon.save(userIdOf(req), input);
    res.status(201).json(entry);
  });

  router.get("/entries", auth, async (req, res) => {
    res.json({ entries: await carbon.list(userIdOf(req)) });
  });

  router.delete("/entries/:id", auth, async (req, res) => {
    await carbon.remove(userIdOf(req), String(req.params.id));
    res.status(204).end();
  });

  return router;
}
