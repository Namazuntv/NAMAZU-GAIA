import type { CarbonCategory } from "@namazu/shared";

/** Modo de gráfico: sigue al tema de la app. */
export type ChartMode = "light" | "dark";

/**
 * Colores del sistema de datos (ver skill dataviz, references/palette.md):
 * las categorías ocupan los slots 1-4 en orden fijo, nunca rotan ni se generan.
 * El modo oscuro usa los mismos tonos, ajustados para la superficie oscura.
 */
export const CATEGORY_COLORS: Record<ChartMode, Record<CarbonCategory, string>> = {
  light: { transport: "#257de0", energy: "#f47230", food: "#00b894", waste: "#f2a600" },
  dark: { transport: "#338ced", energy: "#e76624", food: "#00a888", waste: "#d28e05" },
};

export const CHART_INK: Record<
  ChartMode,
  { surface: string; line: string; grid: string; axis: string; text: string }
> = {
  light: { surface: "#ffffff", line: "#257de0", grid: "#e7e7e7", axis: "#c2c2c2", text: "#666666" },
  dark: { surface: "#191919", line: "#338ced", grid: "#303030", axis: "#474747", text: "#9c9c9c" },
};
