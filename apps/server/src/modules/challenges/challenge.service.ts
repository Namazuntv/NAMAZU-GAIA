import type {
  ChallengeAdmin,
  ChallengeAdminInput,
  ChallengeSummary,
  ChallengeWithProgress,
  CheckInResponse,
} from "@namazu/shared";
import { notFound } from "../../core/errors.js";
import type { UserDataSource } from "../profile/profile.service.js";
import type {
  ChallengeRecord,
  ChallengeRepository,
  CheckInRecord,
} from "./challenge.repository.js";
import {
  currentStreak,
  isCompleted,
  longestStreak,
  progressDays,
  todayUtc,
} from "./challenge.rules.js";

export interface ChallengeServiceDeps {
  challenges: ChallengeRepository;
  now?: () => Date;
}

function datesFor(checkIns: CheckInRecord[], challengeId: string): string[] {
  return checkIns.filter((c) => c.challengeId === challengeId).map((c) => c.date);
}

/** Forma pública de un reto: sin la clave interna del catálogo. */
function toPublic(challenge: ChallengeRecord): Omit<ChallengeRecord, "key"> {
  const { key: _key, ...rest } = challenge;
  return rest;
}

export class ChallengeService {
  private readonly now: () => Date;

  constructor(private readonly deps: ChallengeServiceDeps) {
    this.now = deps.now ?? (() => new Date());
  }

  /** Catálogo público. Si hay usuario, añade su progreso en cada reto. */
  async list(userId?: string): Promise<ChallengeWithProgress[]> {
    const challenges = await this.deps.challenges.listActive();
    const checkIns = userId ? await this.deps.challenges.listCheckIns(userId) : [];
    const today = todayUtc(this.now());

    return challenges.map((challenge) => {
      const dates = datesFor(checkIns, challenge.id);
      return {
        ...toPublic(challenge),
        progressDays: progressDays(dates, challenge.targetDays),
        completed: isCompleted(dates, challenge.targetDays),
        checkedInToday: dates.includes(today),
      };
    });
  }

  async summary(userId: string): Promise<ChallengeSummary> {
    const [challenges, checkIns] = await Promise.all([
      this.deps.challenges.listActive(),
      this.deps.challenges.listCheckIns(userId),
    ]);
    const completed = challenges.filter((c) => isCompleted(datesFor(checkIns, c.id), c.targetDays));
    // La racha cuenta días con cualquier registro, de cualquier reto.
    const allDates = checkIns.map((c) => c.date);
    return {
      points: completed.reduce((sum, c) => sum + c.points, 0),
      currentStreak: currentStreak(allDates, todayUtc(this.now())),
      longestStreak: longestStreak(allDates),
      completedCount: completed.length,
    };
  }

  /**
   * Registra el día de hoy (UTC). Repetirlo el mismo día no cuenta dos veces.
   * Los puntos se dan solo en el registro que completa el reto.
   */
  async checkIn(userId: string, challengeId: string): Promise<CheckInResponse> {
    const challenge = await this.deps.challenges.findActive(challengeId);
    if (!challenge) throw notFound("Reto no encontrado");

    const today = todayUtc(this.now());
    const before = datesFor(await this.deps.challenges.listCheckIns(userId), challenge.id);
    const wasCompleted = isCompleted(before, challenge.targetDays);

    const added = await this.deps.challenges.addCheckIn(userId, challenge.id, today);
    const after = added ? [...before, today] : before;
    const completed = isCompleted(after, challenge.targetDays);

    return {
      challengeId: challenge.id,
      progressDays: progressDays(after, challenge.targetDays),
      completed,
      alreadyChecked: !added,
      pointsEarned: added && completed && !wasCompleted ? challenge.points : 0,
    };
  }

  /** Panel: todos los retos, también los inactivos. */
  async adminList(): Promise<ChallengeAdmin[]> {
    return this.deps.challenges.listAll();
  }

  async adminCreate(input: ChallengeAdminInput): Promise<ChallengeAdmin> {
    return this.deps.challenges.create(input);
  }

  /** La clave es estable: se ignora si llega en una edición. */
  async adminUpdate(id: string, input: ChallengeAdminInput): Promise<ChallengeAdmin> {
    const { key: _key, ...editable } = input;
    const updated = await this.deps.challenges.update(id, editable);
    if (!updated) throw notFound("Reto no encontrado");
    return updated;
  }

  /** Registro en el exportador y borrado de cuenta del perfil. */
  get dataSource(): UserDataSource {
    return {
      name: "challenges",
      exportFor: async (userId) => ({
        checkIns: await this.deps.challenges.listCheckIns(userId),
      }),
      deleteFor: (userId) => this.deps.challenges.deleteCheckInsForUser(userId),
    };
  }
}
