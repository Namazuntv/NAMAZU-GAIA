import type { ChallengeSummary, ChallengeWithProgress } from "@namazu/shared";

export const challengeFixture: ChallengeWithProgress = {
  id: "64b000000000000000000001",
  title: { es: "Moverte sin coche: bici o a pie", en: "Get around by bike or on foot" },
  description: {
    es: "Registra un día en que te muevas en bici o a pie en lugar de en coche.",
    en: "Log a day when you get around by bike or on foot instead of by car.",
  },
  category: "transport",
  targetDays: 3,
  points: 10,
  progressDays: 1,
  completed: false,
  checkedInToday: false,
};

export const summaryFixture: ChallengeSummary = {
  points: 0,
  currentStreak: 1,
  longestStreak: 1,
  completedCount: 0,
};
