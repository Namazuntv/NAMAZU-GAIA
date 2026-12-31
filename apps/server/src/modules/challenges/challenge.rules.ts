/** Reglas puras de retos. Las fechas son AAAA-MM-DD en UTC. */

const DAY_MS = 24 * 60 * 60 * 1000;

export function todayUtc(now: Date): string {
  return now.toISOString().slice(0, 10);
}

function toMs(date: string): number {
  return Date.parse(`${date}T00:00:00.000Z`);
}

/** Días completos entre dos fechas (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toMs(b) - toMs(a)) / DAY_MS);
}

/** Días distintos registrados para un reto, sin pasarse del objetivo. */
export function progressDays(dates: string[], targetDays: number): number {
  return Math.min(new Set(dates).size, targetDays);
}

export function isCompleted(dates: string[], targetDays: number): boolean {
  return new Set(dates).size >= targetDays;
}

/**
 * Racha actual: días consecutivos con al menos un registro, contando hacia atrás desde hoy.
 * Si hoy todavía no hay registro, la racha sigue viva si ayer sí lo hubo.
 */
export function currentStreak(dates: string[], today: string): number {
  const days = [...new Set(dates)].sort().reverse();
  const latest = days[0];
  if (latest === undefined) return 0;
  const gap = daysBetween(latest, today);
  if (gap > 1 || gap < 0) return 0;

  let streak = 1;
  for (let i = 1; i < days.length; i += 1) {
    if (daysBetween(days[i] ?? "", days[i - 1] ?? "") !== 1) break;
    streak += 1;
  }
  return streak;
}

/** Racha más larga de toda la historia de la persona. */
export function longestStreak(dates: string[]): number {
  const days = [...new Set(dates)].sort();
  let best = 0;
  let run = 0;
  for (let i = 0; i < days.length; i += 1) {
    run = i > 0 && daysBetween(days[i - 1] ?? "", days[i] ?? "") === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}
