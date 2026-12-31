import jwt from "jsonwebtoken";
import { z } from "zod";
import type { UserRole } from "@namazu/shared";
import { userRoleSchema } from "@namazu/shared";

const ISSUER = "namazu-gaia";
const AUDIENCE = "namazu-gaia-api";

const claimsSchema = z.object({
  sub: z.string().min(1),
  role: userRoleSchema,
});

export interface AccessClaims {
  sub: string;
  role: UserRole;
}

/** Access token JWT de vida corta (ADR 0002). Firmado con HS256. */
export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly ttlSeconds = 15 * 60,
  ) {}

  signAccess(claims: AccessClaims): string {
    return jwt.sign(claims, this.secret, {
      algorithm: "HS256",
      expiresIn: this.ttlSeconds,
      issuer: ISSUER,
      audience: AUDIENCE,
    });
  }

  verifyAccess(token: string): AccessClaims {
    const payload = jwt.verify(token, this.secret, {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    const { sub, role } = claimsSchema.parse(payload);
    return { sub, role };
  }
}
