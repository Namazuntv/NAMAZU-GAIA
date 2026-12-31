import type { PublicUser } from "@namazu/shared";
import type { UserRecord } from "./user.repository.js";

/** Convierte el registro interno en datos seguros para el cliente (sin hash de contraseña). */
export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    countryCode: user.countryCode,
    preferences: { locale: user.preferences.locale, theme: user.preferences.theme },
    createdAt: user.createdAt.toISOString(),
  };
}
