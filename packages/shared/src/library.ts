import { z } from "zod";
import { countryCodeSchema } from "./auth.js";

/**
 * Biblioteca natural. Cada ficha guarda su fuente (nombre, URL y licencia) y la fecha de revisión.
 * Las fichas nacen como borrador sin revisión; solo las revisadas por una persona se publican.
 */
export const LIBRARY_KINDS = ["species", "ecosystem", "natural-area"] as const;
export const libraryKindSchema = z.enum(LIBRARY_KINDS);
export type LibraryKind = z.infer<typeof libraryKindSchema>;

/** Categorías de la UICN. Solo se asigna cuando una persona lo confirma en la fuente oficial. */
export const IUCN_STATUSES = ["EX", "EW", "CR", "EN", "VU", "NT", "LC", "DD", "NE"] as const;
export const iucnStatusSchema = z.enum(IUCN_STATUSES);

const shortText = z.string().trim().min(1).max(300);
const longText = z.string().trim().min(1).max(4000);
const localizedShort = z.object({ es: shortText, en: shortText });
const localizedLong = z.object({ es: longText, en: longText });

export const librarySourceSchema = z.object({
  name: shortText,
  url: z.url(),
  license: shortText,
});
export type LibrarySource = z.infer<typeof librarySourceSchema>;

/** Campos propios de cada tipo de ficha (sin identificador, fuente ni fecha de revisión). */
export const speciesFieldsSchema = z.object({
  scientificName: shortText,
  commonNames: z.object({
    es: z.array(shortText).max(10),
    en: z.array(shortText).max(10),
  }),
  taxonGroup: shortText,
  iucnStatus: iucnStatusSchema.nullable(),
  /** Estados de amenaza tal como los reporta la fuente. No son la categoría UICN verificada. */
  reportedStatuses: z.array(shortText).max(10),
});

export const ecosystemFieldsSchema = z.object({
  name: localizedShort,
  description: localizedLong,
  region: shortText,
  threats: localizedLong.nullable(),
});

/** Punto representativo del área (WGS84). Opcional: solo las áreas con ubicación aparecen en el mapa. */
export const geoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type GeoPoint = z.infer<typeof geoPointSchema>;

export const naturalAreaFieldsSchema = z.object({
  name: localizedShort,
  description: localizedLong,
  protectionCategory: shortText,
  countryCode: countryCodeSchema,
  areaKm2: z.number().nonnegative().nullable(),
  location: geoPointSchema.nullish(),
});

export const libraryFieldSchemas = {
  species: speciesFieldsSchema,
  ecosystem: ecosystemFieldsSchema,
  "natural-area": naturalAreaFieldsSchema,
} as const;

const entryBase = {
  id: z.string().min(1),
  source: librarySourceSchema,
  reviewedAt: z.iso.datetime().nullable(),
};

export const naturalAreaEntrySchema = z.object({
  kind: z.literal("natural-area"),
  ...entryBase,
  ...naturalAreaFieldsSchema.shape,
});

export const libraryEntrySchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("species"), ...entryBase, ...speciesFieldsSchema.shape }),
  z.object({ kind: z.literal("ecosystem"), ...entryBase, ...ecosystemFieldsSchema.shape }),
  naturalAreaEntrySchema,
]);
export type LibraryEntry = z.infer<typeof libraryEntrySchema>;

export const libraryListQuerySchema = z.object({
  kind: libraryKindSchema.default("species"),
  q: z.string().trim().max(100).optional(),
  country: countryCodeSchema.optional(),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  limit: z.coerce.number().int().min(1).max(50).default(24),
});
export type LibraryListQuery = z.infer<typeof libraryListQuerySchema>;

export const libraryListResponseSchema = z.object({
  entries: z.array(libraryEntrySchema),
  hasMore: z.boolean(),
});
export type LibraryListResponse = z.infer<typeof libraryListResponseSchema>;

export const libraryStatusSchema = z.enum(["borrador", "publicado"]);

/** Ficha de área natural en el panel de administración: incluye si ya está publicada. */
export const naturalAreaAdminSchema = naturalAreaEntrySchema.extend({
  status: libraryStatusSchema,
});
export type NaturalAreaAdmin = z.infer<typeof naturalAreaAdminSchema>;

/** Alta y edición de áreas naturales desde el panel. La fuente y los campos se validan igual que en la biblioteca. */
export const naturalAreaAdminInputSchema = z.object({
  source: librarySourceSchema,
  fields: naturalAreaFieldsSchema,
});
export type NaturalAreaAdminInput = z.infer<typeof naturalAreaAdminInputSchema>;

export const naturalAreaAdminListResponseSchema = z.object({
  areas: z.array(naturalAreaAdminSchema),
});
