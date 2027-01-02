import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().url().default("http://localhost:5173"),
  MONGODB_URI: z.string().default("mongodb://localhost:27017/namazu-gaia"),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET debe tener al menos 32 caracteres")
    .default("dev-only-secret-change-me-please-32"),
  RESEND_API_KEY: z.string().optional(),
  MAIL_FROM: z.string().default("NAMAZU-GAIA <no-reply@example.com>"),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
  /** Máximo de peticiones por IP y 15 minutos para toda la API. */
  API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  /** Saltos de proxy de confianza (Render = 1). Sin esto, el límite de intentos ve la IP del proxy. */
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  /** DSN de Sentry. Vacío = sin registro de errores externo. */
  SENTRY_DSN: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

/** Valida las variables de entorno. Lanza un error legible si algo falta o es inválido. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Configuración inválida: ${details}`);
  }
  if (parsed.data.NODE_ENV === "production" && parsed.data.JWT_SECRET.startsWith("dev-only")) {
    throw new Error("Configuración inválida: JWT_SECRET de desarrollo no permitido en producción");
  }
  return parsed.data;
}
