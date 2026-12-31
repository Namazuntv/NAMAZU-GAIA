import { Router } from "express";
import { deleteAccountSchema, updateProfileSchema } from "@namazu/shared";
import { REFRESH_COOKIE } from "../auth/auth.controller.js";
import { requireAuth } from "../../middlewares/auth.js";
import { badRequest } from "../../core/errors.js";
import type { Container } from "../../container.js";
import { toPublicUser } from "../users/user.mapper.js";

export function createProfileRouter(container: Container): Router {
  const router = Router();
  const auth = requireAuth(container.tokens);
  const { profile } = container;
  const userId = (req: { auth?: { sub: string } }): string => {
    if (!req.auth) throw badRequest("Sesión no válida");
    return req.auth.sub;
  };

  router.get("/", auth, async (req, res) => {
    const user = await profile.getProfile(userId(req));
    res.json(toPublicUser(user));
  });

  router.patch("/", auth, async (req, res) => {
    const input = updateProfileSchema.parse(req.body);
    const user = await profile.updateProfile(userId(req), input);
    res.json(toPublicUser(user));
  });

  router.get("/export", auth, async (req, res) => {
    const data = await profile.exportAccount(userId(req));
    res.setHeader("Content-Disposition", 'attachment; filename="namazu-gaia-datos.json"');
    res.json(data);
  });

  router.delete("/", auth, async (req, res) => {
    const input = deleteAccountSchema.parse(req.body);
    await profile.deleteAccount(userId(req), input.password);
    res.clearCookie(REFRESH_COOKIE, { path: "/api/auth" });
    res.status(204).end();
  });

  return router;
}
