import { z } from "zod";

/** Idiomas admitidos por la interfaz y por el contenido de la biblioteca. */
export const SUPPORTED_LOCALES = ["es", "en"] as const;
export const localeSchema = z.enum(SUPPORTED_LOCALES);
export type Locale = z.infer<typeof localeSchema>;

export const DEFAULT_LOCALE: Locale = "es";
