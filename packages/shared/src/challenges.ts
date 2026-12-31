import { z } from "zod";
import { carbonCategorySchema } from "./carbon.js";

/**
 * Retos: una acción que la persona registra en días distintos. Completar el reto da puntos.
 * El progreso, la racha y los puntos se calculan a partir de los días registrados.
 */
const shortText = z.string().trim().min(1).max(200);
const localized = z.object({ es: shortText, en: shortText });

export const challengeSchema = z.object({
  id: z.string().min(1),
  title: localized,
  description: localized,
  category: carbonCategorySchema,
  targetDays: z.number().int().min(1).max(60),
  points: z.number().int().min(1).max(100),
});
export type Challenge = z.infer<typeof challengeSchema>;

export const challengeWithProgressSchema = challengeSchema.extend({
  progressDays: z.number().int().min(0),
  completed: z.boolean(),
  checkedInToday: z.boolean(),
});
export type ChallengeWithProgress = z.infer<typeof challengeWithProgressSchema>;

export const challengeListResponseSchema = z.object({
  challenges: z.array(challengeWithProgressSchema),
});

export const challengeSummarySchema = z.object({
  points: z.number().int().min(0),
  currentStreak: z.number().int().min(0),
  longestStreak: z.number().int().min(0),
  completedCount: z.number().int().min(0),
});
export type ChallengeSummary = z.infer<typeof challengeSummarySchema>;

export const checkInResponseSchema = z.object({
  challengeId: z.string(),
  progressDays: z.number().int().min(0),
  completed: z.boolean(),
  /** true si el día ya estaba registrado: no se cuenta dos veces. */
  alreadyChecked: z.boolean(),
  pointsEarned: z.number().int().min(0),
});
export type CheckInResponse = z.infer<typeof checkInResponseSchema>;

/** Alta y edición de retos desde el panel. La clave es estable y se usa para sembrar el catálogo. */
export const challengeAdminInputSchema = z.object({
  key: z
    .string()
    .min(3)
    .max(60)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Usa minúsculas, números y guiones"),
  title: localized,
  description: localized,
  category: carbonCategorySchema,
  targetDays: z.number().int().min(1).max(60),
  points: z.number().int().min(1).max(100),
  active: z.boolean(),
});
export type ChallengeAdminInput = z.infer<typeof challengeAdminInputSchema>;

export const challengeAdminSchema = challengeAdminInputSchema.extend({
  id: z.string().min(1),
});
export type ChallengeAdmin = z.infer<typeof challengeAdminSchema>;

export const challengeAdminListResponseSchema = z.object({
  challenges: z.array(challengeAdminSchema),
});
