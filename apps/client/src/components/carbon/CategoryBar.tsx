import { CARBON_CATEGORIES, type CarbonCategory, type Locale } from "@namazu/shared";
import { CATEGORY_COLORS, CHART_INK, type ChartMode } from "../../features/carbon/palette";
import { formatKg, formatPercent } from "../../features/carbon/model";

interface CategoryBarProps {
  byCategory: Record<CarbonCategory, number>;
  total: number;
  mode: ChartMode;
  locale: Locale;
  labels: Record<CarbonCategory, string>;
  unit: string;
  summary: string;
}

/**
 * Barra segmentada fina (8 px, extremos redondeados, sin texto) con leyenda que sí muestra
 * cada valor. Las categorías con valor cero no dibujan segmento.
 */
export function CategoryBar({
  byCategory,
  total,
  mode,
  locale,
  labels,
  unit,
  summary,
}: CategoryBarProps) {
  const colors = CATEGORY_COLORS[mode];
  const surface = CHART_INK[mode].surface;
  const present = CARBON_CATEGORIES.filter((c) => byCategory[c] > 0);

  return (
    <div className="flex flex-col gap-3">
      <div
        role="img"
        aria-label={summary}
        className="flex h-2 w-full overflow-hidden rounded-full bg-line"
      >
        {present.map((category, index) => (
          <span
            key={category}
            style={{
              width: `${total > 0 ? (byCategory[category] / total) * 100 : 0}%`,
              backgroundColor: colors[category],
              borderLeft: index > 0 ? `2px solid ${surface}` : undefined,
            }}
          />
        ))}
      </div>
      <ul className="flex flex-col gap-1 text-sm">
        {CARBON_CATEGORIES.map((category) => {
          const share = total > 0 ? byCategory[category] / total : 0;
          return (
            <li key={category} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block size-2.5 rounded-sm"
                style={{ backgroundColor: colors[category] }}
              />
              <span>{labels[category]}</span>
              <span className="ml-auto tabular-nums text-fg-muted">
                {formatKg(byCategory[category], locale)} {unit} · {formatPercent(share, locale)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
