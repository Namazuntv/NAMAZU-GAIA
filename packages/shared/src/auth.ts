import { z } from "zod";
import { localeSchema } from "./locale.js";
import { themeSchema, userRoleSchema } from "./roles.js";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
/** bcrypt solo usa los primeros 72 bytes UTF-8: una contraseña más larga se truncaría en silencio. */
export const PASSWORD_MAX_BYTES = 72;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Correo no válido")
  .max(254, "Correo demasiado largo");

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`)
  .max(PASSWORD_MAX_LENGTH, "La contraseña es demasiado larga")
  .refine(
    (value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES,
    `La contraseña ocupa más de ${PASSWORD_MAX_BYTES} bytes (las letras acentuadas y los emojis ocupan más)`,
  );

export const nameSchema = z
  .string()
  .trim()
  .min(1, "Escribe tu nombre")
  .max(80, "Nombre demasiado largo");

/** Código de país ISO 3166-1 alfa-2 en mayúsculas (por ejemplo "MX", "ES"). */
export const countryCodeSchema = z
  .string()
  .regex(/^[A-Z]{2}$/, "Código de país ISO 3166-1 alfa-2 en mayúsculas");

export const preferencesSchema = z.object({
  locale: localeSchema,
  theme: themeSchema,
});

export type Preferences = z.infer<typeof preferencesSchema>;

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Escribe tu contraseña").max(PASSWORD_MAX_LENGTH),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: z.string().min(32).max(200),
  password: passwordSchema,
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});

export const updateProfileSchema = z
  .object({
    name: nameSchema.optional(),
    countryCode: countryCodeSchema.nullable().optional(),
    preferences: preferencesSchema.partial().optional(),
  })
  .strict();

export const publicUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: userRoleSchema,
  countryCode: countryCodeSchema.nullable(),
  preferences: preferencesSchema,
  createdAt: z.string().datetime(),
});

export const authSessionSchema = z.object({
  user: publicUserSchema,
  accessToken: z.string(),
});

export const accessTokenResponseSchema = z.object({
  accessToken: z.string(),
});

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type PublicUser = z.infer<typeof publicUserSchema>;
export type AuthSession = z.infer<typeof authSessionSchema>;
