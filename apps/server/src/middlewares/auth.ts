import type { RequestHandler } from "express";
import { unauthorized, forbidden } from "../core/errors.js";
import type { AccessClaims, TokenService } from "../modules/auth/token.service.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AccessClaims;
    }
  }
}

/** Exige un access token válido en la cabecera Authorization. */
export function requireAuth(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      next(unauthorized());
      return;
    }
    try {
      req.auth = tokens.verifyAccess(header.slice("Bearer ".length));
      next();
    } catch {
      next(unauthorized("Sesión no válida o caducada"));
    }
  };
}

/** Protección CSRF para endpoints que usan cookies: exige una cabecera personalizada que un formulario externo no puede enviar. */
export const requireCustomHeader: RequestHandler = (req, _res, next) => {
  if (req.headers["x-requested-with"] !== "namazu-gaia") {
    next(forbidden("Cabecera de seguridad ausente"));
    return;
  }
  next();
};

/** Identifica al usuario si envía un token válido; si no, la petición sigue como anónima. */
export function optionalAuth(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const header = req.headers.authorization;
    if (header?.startsWith("Bearer ")) {
      try {
        req.auth = tokens.verifyAccess(header.slice("Bearer ".length));
      } catch {
        // Token caducado o inválido: se trata como anónimo, no como error.
      }
    }
    next();
  };
}
