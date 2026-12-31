import type { Request, Response } from "express";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type AuthSession,
} from "@namazu/shared";
import { REFRESH_TTL_MS, type AuthService, type IssuedSession } from "./auth.service.js";
import { toPublicUser } from "../users/user.mapper.js";

/** Nombre de la cookie del refresh token. Solo la lee el endpoint de refresco. */
export const REFRESH_COOKIE = "ng_rt";
const COOKIE_PATH = "/api/auth";

function refreshCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: COOKIE_PATH,
    maxAge: REFRESH_TTL_MS,
  };
}

function readRefreshCookie(req: Request): string | undefined {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const value = cookies?.[REFRESH_COOKIE];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function toSession(session: IssuedSession): AuthSession {
  return { user: toPublicUser(session.user), accessToken: session.accessToken };
}

export function createAuthController(service: AuthService, cookieSecure: boolean) {
  const cookie = refreshCookieOptions(cookieSecure);

  return {
    register: async (req: Request, res: Response) => {
      const session = await service.register(registerSchema.parse(req.body));
      res.cookie(REFRESH_COOKIE, session.refreshToken, cookie);
      res.status(201).json(toSession(session));
    },

    login: async (req: Request, res: Response) => {
      const input = loginSchema.parse(req.body);
      const session = await service.login(input.email, input.password);
      res.cookie(REFRESH_COOKIE, session.refreshToken, cookie);
      res.json(toSession(session));
    },

    refresh: async (req: Request, res: Response) => {
      const token = readRefreshCookie(req);
      if (!token) {
        res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Sesión no válida" } });
        return;
      }
      const session = await service.refresh(token);
      res.cookie(REFRESH_COOKIE, session.refreshToken, cookie);
      res.json(toSession(session));
    },

    logout: async (req: Request, res: Response) => {
      const token = readRefreshCookie(req);
      if (token) await service.logout(token);
      res.clearCookie(REFRESH_COOKIE, {
        path: COOKIE_PATH,
        httpOnly: true,
        secure: cookieSecure,
        sameSite: "lax",
      });
      res.status(204).end();
    },

    forgotPassword: async (req: Request, res: Response) => {
      const input = forgotPasswordSchema.parse(req.body);
      await service.requestPasswordReset(input.email);
      res.status(202).json({ message: "Si la cuenta existe, enviaremos un enlace." });
    },

    resetPassword: async (req: Request, res: Response) => {
      const input = resetPasswordSchema.parse(req.body);
      await service.resetPassword(input.token, input.password);
      res.status(204).end();
    },
  };
}

export type AuthController = ReturnType<typeof createAuthController>;
