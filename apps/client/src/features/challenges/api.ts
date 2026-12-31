import {
  challengeListResponseSchema,
  challengeSummarySchema,
  checkInResponseSchema,
  type ChallengeSummary,
  type ChallengeWithProgress,
  type CheckInResponse,
} from "@namazu/shared";
import { apiRequest } from "../../lib/api";

/** Catálogo público. Con sesión, cada reto incluye el progreso de la persona. */
export function listChallenges(): Promise<ChallengeWithProgress[]> {
  return apiRequest("/challenges", challengeListResponseSchema).then((data) => data.challenges);
}

export function getSummary(): Promise<ChallengeSummary> {
  return apiRequest("/challenges/summary", challengeSummarySchema);
}

/** Registra el día de hoy. Repetirlo el mismo día no suma otro día. */
export function checkInChallenge(challengeId: string): Promise<CheckInResponse> {
  return apiRequest(
    `/challenges/${encodeURIComponent(challengeId)}/checkins`,
    checkInResponseSchema,
    {
      method: "POST",
    },
  );
}
