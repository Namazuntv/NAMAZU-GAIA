import type { RequestHandler } from "express";
import { forbidden, unauthorized } from "../../core/errors.js";
import type { UserRepository } from "../users/user.repository.js";

/**
 * Exige rol de administración. Comprueba el token y, además, la cuenta en la base de datos:
 * un rol retirado deja de funcionar al instante, sin esperar a que caduque el access token.
 */
export function requireAdmin(users: UserRepository): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) {
      next(unauthorized());
      return;
    }
    if (req.auth.role !== "admin") {
      next(forbidden("Se requiere rol de administrador"));
      return;
    }
    users.findById(req.auth.sub).then(
      (user) => {
        if (user?.role === "admin") next();
        else next(forbidden("Se requiere rol de administrador"));
      },
      (err: unknown) => {
        next(err);
      },
    );
  };
}
