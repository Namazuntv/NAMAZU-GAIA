import { z } from "zod";
import { geoPointSchema, librarySourceSchema } from "./library.js";

/**
 * Lugares: puntos del mapa (por ejemplo, puntos de reciclaje) cargados por una persona administradora.
 * Cada lugar cita su fuente y solo aparece en el mapa cuando está publicado.
 */
export const PLACE_CATEGORIES = ["recycling"] as const;
export const placeCategorySchema = z.enum(PLACE_CATEGORIES);
export type PlaceCategory = z.infer<typeof placeCategorySchema>;

export const placeFieldsSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: placeCategorySchema,
  address: z.string().trim().max(200).nullable(),
  location: geoPointSchema,
  source: librarySourceSchema,
  published: z.boolean(),
});
export type PlaceFields = z.infer<typeof placeFieldsSchema>;

export const placeSchema = placeFieldsSchema.extend({ id: z.string().min(1) });
export type Place = z.infer<typeof placeSchema>;

export const placeListResponseSchema = z.object({ places: z.array(placeSchema) });
