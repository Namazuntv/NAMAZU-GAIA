import { z } from "zod";

/**
 * Calidad del aire: lectura más reciente de PM2.5 cerca de un punto.
 * Sin fuente configurada, la respuesta llega con available: false y no hay lectura.
 */
export const airQualityQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});
export type AirQualityQuery = z.infer<typeof airQualityQuerySchema>;

export const airQualityReadingSchema = z.object({
  parameter: z.literal("pm25"),
  value: z.number().nonnegative(),
  unit: z.string().min(1).max(20),
  measuredAt: z.string().datetime(),
  station: z.string().min(1).max(200),
});
export type AirQualityReading = z.infer<typeof airQualityReadingSchema>;

export const airQualityResponseSchema = z.object({
  available: z.boolean(),
  reading: airQualityReadingSchema.nullable(),
});
export type AirQualityResponse = z.infer<typeof airQualityResponseSchema>;
