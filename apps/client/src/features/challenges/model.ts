/** Porcentaje de avance para la barra, entre 0 y 100. Un reto sin días objetivo no avanza. */
export function progressPercent(progressDays: number, targetDays: number): number {
  if (targetDays <= 0) return 0;
  return Math.min(100, Math.round((progressDays / targetDays) * 100));
}
