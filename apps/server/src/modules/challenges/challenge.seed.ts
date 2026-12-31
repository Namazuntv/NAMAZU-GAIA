import type { ChallengeRecord, ChallengeRepository } from "./challenge.repository.js";

export type ChallengeDefinition = Omit<ChallengeRecord, "id">;

/**
 * Retos iniciales. Describen una conducta, sin afirmaciones de impacto:
 * el progreso es lo que la persona registra, no una medición.
 */
export const CHALLENGE_DEFINITIONS: ChallengeDefinition[] = [
  {
    key: "bici-o-pie",
    title: { es: "Moverte sin coche: bici o a pie", en: "Get around by bike or on foot" },
    description: {
      es: "Registra un día en que te muevas en bici o a pie en lugar de en coche.",
      en: "Log a day when you get around by bike or on foot instead of by car.",
    },
    category: "transport",
    targetDays: 3,
    points: 10,
  },
  {
    key: "transporte-publico",
    title: { es: "Usa el transporte público", en: "Use public transport" },
    description: {
      es: "Registra un día en que uses transporte público para tus trayectos.",
      en: "Log a day when you use public transport for your trips.",
    },
    category: "transport",
    targetDays: 5,
    points: 15,
  },
  {
    key: "dia-sin-carne-roja",
    title: { es: "Un día sin carne roja", en: "A day without red meat" },
    description: {
      es: "Registra un día en que no comas carne roja.",
      en: "Log a day when you eat no red meat.",
    },
    category: "food",
    targetDays: 3,
    points: 10,
  },
  {
    key: "apagar-luces",
    title: { es: "Apaga lo que no usas", en: "Switch off what you are not using" },
    description: {
      es: "Registra un día en que apagues luces y aparatos que no estás usando.",
      en: "Log a day when you switch off lights and devices you are not using.",
    },
    category: "energy",
    targetDays: 5,
    points: 10,
  },
  {
    key: "separar-papel",
    title: { es: "Separa el papel y el cartón", en: "Separate paper and cardboard" },
    description: {
      es: "Registra un día en que separes el papel y el cartón para reciclar.",
      en: "Log a day when you separate paper and cardboard for recycling.",
    },
    category: "waste",
    targetDays: 3,
    points: 10,
  },
  {
    key: "composta",
    title: { es: "Composta tus restos orgánicos", en: "Compost your food scraps" },
    description: {
      es: "Registra un día en que separes tus restos orgánicos para compostarlos.",
      en: "Log a day when you set aside food scraps to compost.",
    },
    category: "waste",
    targetDays: 7,
    points: 20,
  },
];

/** Carga el catálogo por clave estable. Idempotente: se ejecuta en cada arranque. */
export async function seedChallenges(
  repo: ChallengeRepository,
  definitions: ChallengeDefinition[] = CHALLENGE_DEFINITIONS,
): Promise<void> {
  for (const definition of definitions) {
    await repo.upsertChallenge(definition);
  }
}
