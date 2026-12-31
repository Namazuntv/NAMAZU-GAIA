import { Router } from "express";
import { requireCustomHeader } from "../../middlewares/auth.js";
import type { Container } from "../../container.js";
import { createAuthController } from "./auth.controller.js";

export function createAuthRouter(container: Container): Router {
  const controller = createAuthController(container.auth, container.cookieSecure);
  const router = Router();

  // Limitados por IP para frenar fuerza bruta (OWASP A07).
  router.post("/register", container.authLimiter, controller.register);
  router.post("/login", container.authLimiter, controller.login);
  router.post("/forgot-password", container.authLimiter, controller.forgotPassword);
  router.post("/reset-password", container.authLimiter, controller.resetPassword);

  // Usan la cookie de sesión: exigen cabecera personalizada (protección CSRF).
  router.post("/refresh", requireCustomHeader, controller.refresh);
  router.post("/logout", requireCustomHeader, controller.logout);

  return router;
}
